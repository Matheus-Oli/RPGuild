using System.Net;
using System.Net.Http.Json;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Perfil;

/// <summary>
/// A conta criada pelo "Continuar com Google", que não tem senha.
/// </summary>
[Collection(IntegrationCollection.Name)]
public sealed class ContaSemSenhaTests(PostgresFixture postgres) : IDisposable
{
    private const string NovaSenha = "novaSenha99";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Login_ContaSemSenha_Retorna401ComAMensagemDeCredenciais()
    {
        // Arrange
        var (logado, _) = await _factory.CriarContaDoGoogleAsync();
        using var cliente = _factory.CriarCliente();

        // Act
        var resposta = await cliente.PostAsJsonAsync("/api/auth/login", new { logado.Dados.Email, senha = NovaSenha });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Unauthorized);
        var problema = (await resposta.Content.ReadFromJsonAsync<ProblemaResponse>())!;
        problema.Title.ShouldBe("Credenciais inválidas");
        problema.Detail.ShouldBe("E-mail ou senha incorretos.");
    }

    [Fact]
    public async Task EsqueciASenha_ContaSemSenha_CriaASenhaEOLoginPassaAFuncionar()
    {
        // Arrange
        var (logado, _) = await _factory.CriarContaDoGoogleAsync();
        var token = await _factory.PedirRedefinicaoAsync(logado.Dados.Email);
        using var cliente = _factory.CriarCliente();

        // Act
        var reset = await cliente.PostAsJsonAsync("/api/auth/reset-password", new { token, novaSenha = NovaSenha });

        // Assert
        reset.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        var login = await cliente.PostAsJsonAsync("/api/auth/login", new { logado.Dados.Email, senha = NovaSenha });
        login.StatusCode.ShouldBe(HttpStatusCode.OK);
        var token2 = (await login.Content.ReadFromJsonAsync<TokenResponse>())!;
        (await _factory.PerfilAsync(token2.AccessToken)).TemSenha.ShouldBeTrue();
    }

    [Fact]
    public async Task DefinirSenha_ContaSemSenha_Retorna204SemPedirASenhaAtual()
    {
        // Arrange
        var (logado, _) = await _factory.CriarContaDoGoogleAsync();
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);

        // Act
        var resposta = await cliente.PostAsJsonAsync("/api/me/password/set", new { nova = NovaSenha });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await _factory.PerfilAsync(logado.AccessToken)).TemSenha.ShouldBeTrue();
        using var anonimo = _factory.CriarCliente();
        var login = await anonimo.PostAsJsonAsync("/api/auth/login", new { logado.Dados.Email, senha = NovaSenha });
        login.StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task DefinirSenha_ContaComSenha_Retorna409()
    {
        // Arrange
        var logado = await _factory.CriarUsuarioELogarAsync();
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);

        // Act
        var resposta = await cliente.PostAsJsonAsync("/api/me/password/set", new { nova = NovaSenha });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Conflict);
        using var anonimo = _factory.CriarCliente();
        var login = await anonimo.PostAsJsonAsync("/api/auth/login", new { logado.Dados.Email, logado.Dados.Senha });
        login.StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task DefinirSenha_ForaDaPolitica_Retorna400()
    {
        // Arrange
        var (logado, _) = await _factory.CriarContaDoGoogleAsync();
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);

        // Act
        var resposta = await cliente.PostAsJsonAsync("/api/me/password/set", new { nova = "curta" });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
        (await resposta.Content.ReadAsStringAsync()).ShouldContain("\"newPassword\"");
    }

    [Fact]
    public async Task TrocarEmail_ContaSemSenha_Retorna400PedindoParaDefinirSenha()
    {
        // Arrange
        var (logado, _) = await _factory.CriarContaDoGoogleAsync();
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);

        // Act
        var resposta = await cliente.PutAsJsonAsync("/api/me/email", new { novoEmail = NovoUsuario.Gerar().Email, senha = "qualquer1" });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
        (await resposta.Content.ReadFromJsonAsync<ProblemaResponse>())!.Title.ShouldBe("Conta sem senha");
    }

    [Fact]
    public async Task TrocarSenha_ContaSemSenha_Retorna400PedindoParaDefinirSenha()
    {
        // Arrange
        var (logado, _) = await _factory.CriarContaDoGoogleAsync();
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);

        // Act
        var resposta = await cliente.PutAsJsonAsync("/api/me/password", new { atual = "qualquer1", nova = NovaSenha });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
        (await resposta.Content.ReadFromJsonAsync<ProblemaResponse>())!.Title.ShouldBe("Conta sem senha");
    }

    [Fact]
    public async Task Excluir_ContaSemSenhaComGoogleRecenteDaMesmaConta_Retorna204()
    {
        // Arrange
        var (logado, conta) = await _factory.CriarContaDoGoogleAsync();
        var idToken = _factory.Google.Emitir(conta with { EmitidoEm = DateTimeOffset.UtcNow });

        // Act
        var resposta = await ExcluirAsync(logado, new { idToken });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        (await cliente.GetAsync("/api/me")).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Excluir_ContaSemSenhaComGoogleDeOutraConta_Retorna400()
    {
        // Arrange
        var (logado, _) = await _factory.CriarContaDoGoogleAsync();
        var idToken = _factory.Google.Emitir(GoogleDeTeste.Conta());

        // Act
        var resposta = await ExcluirAsync(logado, new { idToken });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
        (await resposta.Content.ReadFromJsonAsync<ProblemaResponse>())!.Title.ShouldBe("Confirmação inválida");
    }

    [Fact]
    public async Task Excluir_ContaSemSenhaComGoogleAntigo_Retorna400()
    {
        // Arrange
        var (logado, conta) = await _factory.CriarContaDoGoogleAsync();
        var idToken = _factory.Google.Emitir(conta with { EmitidoEm = DateTimeOffset.UtcNow.AddMinutes(-6) });

        // Act
        var resposta = await ExcluirAsync(logado, new { idToken });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
        (await _factory.PerfilAsync(logado.AccessToken)).TemGoogle.ShouldBeTrue();
    }

    [Fact]
    public async Task Excluir_ContaSemSenhaComSenhaQualquer_Retorna400()
    {
        // Arrange
        var (logado, _) = await _factory.CriarContaDoGoogleAsync();

        // Act
        var resposta = await ExcluirAsync(logado, new { senha = "qualquer1" });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
        (await resposta.Content.ReadFromJsonAsync<ProblemaResponse>())!.Title.ShouldBe("Confirmação inválida");
    }

    [Fact]
    public async Task Excluir_ContaComSenhaSoComGoogle_Retorna400ENaoExclui()
    {
        // Arrange
        var logado = await _factory.CriarUsuarioELogarAsync();
        var conta = GoogleDeTeste.Conta(logado.Dados.Email);
        (await _factory.EntrarComGoogleAsync(conta)).EnsureSuccessStatusCode();
        var idToken = _factory.Google.Emitir(conta);

        // Act
        var resposta = await ExcluirAsync(logado, new { idToken });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
        (await _factory.PerfilAsync(logado.AccessToken)).TemSenha.ShouldBeTrue();
    }

    [Fact]
    public async Task Excluir_ContaComSenhaCerta_Retorna204()
    {
        // Arrange
        var logado = await _factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await ExcluirAsync(logado, new { senha = logado.Dados.Senha });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NoContent);
    }

    private async Task<HttpResponseMessage> ExcluirAsync(UsuarioLogado logado, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        using var requisicao = new HttpRequestMessage(HttpMethod.Delete, "/api/me")
        {
            Content = JsonContent.Create(corpo, options: JsonDoContrato.Opcoes),
        };
        return await cliente.SendAsync(requisicao);
    }
}
