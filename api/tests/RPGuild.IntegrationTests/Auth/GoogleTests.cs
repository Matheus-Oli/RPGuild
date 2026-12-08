using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Time.Testing;
using Microsoft.IdentityModel.JsonWebTokens;
using RPGuild.Application.Contas;
using RPGuild.Infrastructure.Contas;
using RPGuild.Infrastructure.Identity;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Auth;

[Collection(IntegrationCollection.Name)]
public sealed class GoogleTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Google_TokenInvalido_Retorna401()
    {
        // Arrange
        using var cliente = _factory.CriarCliente();

        // Act
        var resposta = await cliente.PostAsJsonAsync(GoogleDeTeste.UrlEntrar, new { idToken = "token-que-o-google-nao-emitiu" });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Unauthorized);
        RefreshCookie.Ler(resposta).ShouldBeNull();
    }

    [Fact]
    public async Task Google_EmailNaoVerificado_Retorna401SemLigarAConta()
    {
        // Arrange
        var (usuario, _) = await _factory.RegistrarUsuarioAsync();
        var conta = GoogleDeTeste.Conta(usuario.Email) with { EmailVerificado = false };

        // Act
        var resposta = await _factory.EntrarComGoogleAsync(conta);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Unauthorized);
        (await UsuarioAsync(usuario.Email))!.GoogleSubject.ShouldBeNull();
    }

    [Fact]
    public async Task Google_SemConta_Retorna200ComNeedsNickSemCriarAConta()
    {
        // Arrange
        var conta = GoogleDeTeste.Conta();

        // Act
        var resposta = await _factory.EntrarComGoogleAsync(conta);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        RefreshCookie.Ler(resposta).ShouldBeNull();
        var corpo = (await resposta.Content.ReadFromJsonAsync<CadastroPendenteResponse>())!;
        corpo.PrecisaDeNick.ShouldBeTrue();
        corpo.TokenDeCadastro.ShouldNotBeNullOrEmpty();
        corpo.Nome.ShouldBe(conta.Nome);
        corpo.Email.ShouldBe(conta.Email);
        (await UsuarioAsync(conta.Email)).ShouldBeNull();
    }

    [Fact]
    public async Task Complete_TokenValido_CriaContaSemSenhaComEmailConfirmadoELoga()
    {
        // Arrange
        var conta = GoogleDeTeste.Conta();
        var cadastro = await _factory.PedirCadastroAsync(conta);
        var nick = $"g_{Guid.NewGuid():N}"[..14];

        // Act
        var resposta = await _factory.CompletarAsync(cadastro.TokenDeCadastro, nick, "  Nome Editado  ");

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        RefreshCookie.Ler(resposta).ShouldNotBeNull();
        var token = (await resposta.Content.ReadFromJsonAsync<TokenResponse>())!;
        var jwt = new JsonWebToken(token.AccessToken);
        jwt.GetClaim("nick").Value.ShouldBe(nick);
        jwt.GetClaim("name").Value.ShouldBe("Nome Editado");

        var perfil = await _factory.PerfilAsync(token.AccessToken);
        perfil.Email.ShouldBe(conta.Email);
        perfil.AvatarUrl.ShouldBeNull();
        perfil.TemSenha.ShouldBeFalse();
        perfil.TemGoogle.ShouldBeTrue();

        var usuario = (await UsuarioAsync(conta.Email))!;
        usuario.PasswordHash.ShouldBeNull();
        usuario.EmailConfirmed.ShouldBeTrue();
        usuario.GoogleSubject.ShouldBe(conta.Subject);
    }

    [Fact]
    public async Task Google_ContaJaLigada_EntraNaMesmaConta()
    {
        // Arrange
        var (logado, conta) = await _factory.CriarContaDoGoogleAsync();

        // Act
        var resposta = await _factory.EntrarComGoogleAsync(conta);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        RefreshCookie.Ler(resposta).ShouldNotBeNull();
        var token = (await resposta.Content.ReadFromJsonAsync<TokenResponse>())!;
        ClaimsDoToken.UserId(token.AccessToken).ShouldBe(logado.Id);
    }

    [Fact]
    public async Task Google_ContaComOMesmoEmail_LigaOGoogleEOLoginPorSenhaContinua()
    {
        // Arrange
        var (usuario, criado) = await _factory.RegistrarUsuarioAsync();
        var conta = GoogleDeTeste.Conta(usuario.Email.ToUpperInvariant());

        // Act
        var resposta = await _factory.EntrarComGoogleAsync(conta);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var token = (await resposta.Content.ReadFromJsonAsync<TokenResponse>())!;
        ClaimsDoToken.UserId(token.AccessToken).ShouldBe(criado.Id);

        var perfil = await _factory.PerfilAsync(token.AccessToken);
        perfil.TemSenha.ShouldBeTrue();
        perfil.TemGoogle.ShouldBeTrue();
        var salvo = (await UsuarioAsync(usuario.Email))!;
        salvo.GoogleSubject.ShouldBe(conta.Subject);
        salvo.EmailConfirmed.ShouldBeTrue();

        using var cliente = _factory.CriarCliente();
        var login = await cliente.PostAsJsonAsync("/api/auth/login", new { usuario.Email, usuario.Senha });
        login.StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Google_EmailDeContaLigadaAOutroGoogle_Retorna409()
    {
        // Arrange
        var (_, conta) = await _factory.CriarContaDoGoogleAsync();
        var outra = GoogleDeTeste.Conta(conta.Email);

        // Act
        var resposta = await _factory.EntrarComGoogleAsync(outra);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Google_DepoisDeTrocarOEmail_ContinuaEntrandoPeloGoogle()
    {
        // Arrange
        var logado = await _factory.CriarUsuarioELogarAsync();
        var conta = GoogleDeTeste.Conta(logado.Dados.Email);
        (await _factory.EntrarComGoogleAsync(conta)).EnsureSuccessStatusCode();
        var (_, tokenDeTroca) = await _factory.PedirTrocaDeEmailAsync(logado);
        using (var cliente = _factory.CriarCliente())
        {
            (await cliente.PostAsJsonAsync("/api/me/email/confirm", new { token = tokenDeTroca })).EnsureSuccessStatusCode();
        }

        // Act
        var resposta = await _factory.EntrarComGoogleAsync(conta);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var token = (await resposta.Content.ReadFromJsonAsync<TokenResponse>())!;
        ClaimsDoToken.UserId(token.AccessToken).ShouldBe(logado.Id);
    }

    [Fact]
    public async Task Complete_TokenVencido_Retorna401SemCriarAConta()
    {
        // Arrange
        var relogio = new FakeTimeProvider(DateTimeOffset.UtcNow);
        await using var factory = new RPGuildApiFactory(postgres, relogio);
        var conta = GoogleDeTeste.Conta();
        var cadastro = await factory.PedirCadastroAsync(conta);
        relogio.Advance(RegrasDeConta.ValidadeDoTokenDeCadastroDoGoogle + TimeSpan.FromSeconds(1));

        // Act
        var resposta = await factory.CompletarAsync(cadastro.TokenDeCadastro, $"g_{Guid.NewGuid():N}"[..14]);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Unauthorized);
        (await resposta.Content.ReadFromJsonAsync<ProblemaResponse>())!.Title.ShouldBe("Tempo esgotado");
        (await UsuarioAsync(conta.Email)).ShouldBeNull();
    }

    [Fact]
    public async Task Complete_AccessTokenNoLugarDoTokenDeCadastro_Retorna401()
    {
        // Arrange
        var logado = await _factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await _factory.CompletarAsync(logado.AccessToken, $"g_{Guid.NewGuid():N}"[..14]);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task TokenDeCadastro_ComoBearer_Retorna401()
    {
        // Arrange
        var cadastro = await _factory.PedirCadastroAsync(GoogleDeTeste.Conta());
        using var cliente = _factory.CriarClienteAutenticado(cadastro.TokenDeCadastro);

        // Act
        var resposta = await cliente.GetAsync("/api/me");

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Complete_NickEmUso_Retorna409()
    {
        // Arrange
        var (outro, _) = await _factory.RegistrarUsuarioAsync();
        var cadastro = await _factory.PedirCadastroAsync(GoogleDeTeste.Conta());

        // Act
        var resposta = await _factory.CompletarAsync(cadastro.TokenDeCadastro, outro.Nick.ToUpperInvariant());

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Conflict);
        (await resposta.Content.ReadFromJsonAsync<ProblemaResponse>())!.Title.ShouldBe("Nick em uso");
    }

    [Fact]
    public async Task Complete_NickENomeForaDaRegra_Retorna400ComOsCampos()
    {
        // Arrange
        var cadastro = await _factory.PedirCadastroAsync(GoogleDeTeste.Conta());

        // Act
        var resposta = await _factory.CompletarAsync(cadastro.TokenDeCadastro, "a!", nome: "");

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
        var corpo = await resposta.Content.ReadAsStringAsync();
        corpo.ShouldContain("\"nick\"");
        corpo.ShouldContain("\"name\"");
    }

    [Fact]
    public async Task Complete_DuasVezesComOMesmoToken_Retorna409NaSegunda()
    {
        // Arrange
        var cadastro = await _factory.PedirCadastroAsync(GoogleDeTeste.Conta());
        (await _factory.CompletarAsync(cadastro.TokenDeCadastro, $"g_{Guid.NewGuid():N}"[..14])).EnsureSuccessStatusCode();

        // Act
        var resposta = await _factory.CompletarAsync(cadastro.TokenDeCadastro, $"g_{Guid.NewGuid():N}"[..14]);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Google_Desabilitado_Retorna503NosDoisEndpoints()
    {
        // Arrange
        var cadastro = await _factory.PedirCadastroAsync(GoogleDeTeste.Conta());
        _factory.Google.Habilitado = false;

        // Act
        var entrar = await _factory.EntrarComGoogleAsync(GoogleDeTeste.Conta());
        var completar = await _factory.CompletarAsync(cadastro.TokenDeCadastro, $"g_{Guid.NewGuid():N}"[..14]);

        // Assert
        entrar.DeveSerProblema(HttpStatusCode.ServiceUnavailable);
        completar.DeveSerProblema(HttpStatusCode.ServiceUnavailable);
    }

    [Fact]
    public async Task Google_SemClientIdConfigurado_Retorna503EOLoginPorSenhaFunciona()
    {
        // Arrange: o validador de verdade, sem Google:ClientId na configuração.
        await using var factory = new RPGuildApiFactory(postgres, configurarServicos: services =>
            services.Replace(ServiceDescriptor.Singleton<IValidadorDoGoogle, ValidadorDoGoogle>()));
        using var cliente = factory.CriarCliente();
        var (usuario, _) = await factory.RegistrarUsuarioAsync();

        // Act
        var resposta = await cliente.PostAsJsonAsync(GoogleDeTeste.UrlEntrar, new { idToken = "qualquer" });
        var login = await cliente.PostAsJsonAsync("/api/auth/login", new { usuario.Email, usuario.Senha });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.ServiceUnavailable);
        login.StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    private async Task<ApplicationUser?> UsuarioAsync(string email)
    {
        using var escopo = _factory.Services.CreateScope();
        return await escopo.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>().FindByEmailAsync(email);
    }
}
