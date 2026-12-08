using System.Net;
using System.Net.Http.Json;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Taberna;

[Collection(IntegrationCollection.Name)]
public sealed class PerfilDeUsuarioTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private sealed record CampanhaEmComum(Guid Id, string Nome);

    private sealed record AmizadeComUsuario(string Status, Guid? RequestId, DateTimeOffset? AmigosDesde);

    private sealed record PerfilDeUsuario(
        Guid UserId,
        string Nome,
        string Nick,
        string? AvatarUrl,
        DateTimeOffset NoRpguildDesde,
        List<CampanhaEmComum> CampanhasEmComum,
        AmizadeComUsuario Amizade);

    [Fact]
    public async Task Get_OutroUsuario_Retorna200SemEmailENenhumaAmizade()
    {
        // Arrange
        var (eu, outro) = await _factory.CriarDoisUsuariosLogadosAsync();

        // Act
        var resposta = await _factory.GetAsync(eu, Url(outro.Dados.Nick.ToUpperInvariant()));

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var corpo = await resposta.Content.ReadAsStringAsync();
        corpo.ShouldNotContain(outro.Dados.Email);
        corpo.ShouldContain("\"memberSince\"");
        corpo.ShouldContain("\"friendship\"");

        var perfil = (await resposta.Content.ReadFromJsonAsync<PerfilDeUsuario>())!;
        perfil.UserId.ShouldBe(outro.Id);
        perfil.Nick.ShouldBe(outro.Dados.Nick);
        perfil.NoRpguildDesde.ShouldBe(DateTimeOffset.UtcNow, TimeSpan.FromMinutes(5));
        perfil.CampanhasEmComum.ShouldBeEmpty();
        perfil.Amizade.ShouldBe(new AmizadeComUsuario("none", null, null));
    }

    [Fact]
    public async Task Get_Amigos_TrazAmigosDesde()
    {
        // Arrange
        var (eu, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        await _factory.TornarAmigosAsync(outro, eu);

        // Act
        var perfil = await PerfilAsync(eu, outro);

        // Assert
        perfil.Amizade.Status.ShouldBe("friends");
        perfil.Amizade.AmigosDesde.ShouldNotBeNull();
    }

    [Fact]
    public async Task Get_PedidoPendente_DizQuemEnviouETrazOId()
    {
        // Arrange
        var (eu, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        using (var cliente = _factory.CriarClienteAutenticado(eu.AccessToken))
        {
            (await cliente.PostAsJsonAsync("/api/friends/requests", new { emailOuNick = outro.Dados.Nick })).EnsureSuccessStatusCode();
        }

        // Act
        var meu = await PerfilAsync(eu, outro);
        var dele = await PerfilAsync(outro, eu);

        // Assert
        meu.Amizade.Status.ShouldBe("request_sent");
        dele.Amizade.Status.ShouldBe("request_received");
        meu.Amizade.RequestId.ShouldNotBeNull();
        dele.Amizade.RequestId.ShouldBe(meu.Amizade.RequestId);
    }

    [Fact]
    public async Task Get_CampanhasEmComum_SoAsQueOsDoisDividem()
    {
        // Arrange
        var (eu, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        var juntos = await _factory.CriarCampanhaAsync(eu, "Aventura juntos");
        await _factory.AdicionarJogadorAsync(juntos.Id, outro);
        await _factory.CriarCampanhaAsync(eu, "Só minha");
        await _factory.CriarCampanhaAsync(outro, "Só dele");

        // Act
        var perfil = await PerfilAsync(eu, outro);

        // Assert
        perfil.CampanhasEmComum.ShouldBe([new CampanhaEmComum(juntos.Id, "Aventura juntos")]);
    }

    [Fact]
    public async Task Get_ProprioNick_RetornaSelf()
    {
        // Arrange
        var eu = await _factory.CriarUsuarioELogarAsync();

        // Act
        var perfil = await PerfilAsync(eu, eu);

        // Assert
        perfil.Amizade.Status.ShouldBe("self");
        perfil.CampanhasEmComum.ShouldBeEmpty();
    }

    [Theory]
    [InlineData("ninguem_com_esse")]
    [InlineData("a!")]
    public async Task Get_NickQueNaoExiste_Retorna404(string nick)
    {
        // Arrange
        var eu = await _factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await _factory.GetAsync(eu, Url(nick));

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Get_SemToken_Retorna401()
    {
        // Arrange
        var outro = await _factory.CriarUsuarioELogarAsync();
        using var cliente = _factory.CriarCliente();

        // Act
        var resposta = await cliente.GetAsync(Url(outro.Dados.Nick));

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    private static string Url(string nick) => $"/api/users/{Uri.EscapeDataString(nick)}";

    private async Task<PerfilDeUsuario> PerfilAsync(UsuarioLogado quemVe, UsuarioLogado dono)
    {
        var resposta = await _factory.GetAsync(quemVe, Url(dono.Dados.Nick));
        resposta.EnsureSuccessStatusCode();
        return (await resposta.Content.ReadFromJsonAsync<PerfilDeUsuario>())!;
    }
}
