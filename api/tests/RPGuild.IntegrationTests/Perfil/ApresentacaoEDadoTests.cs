using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Perfil;

[Collection(IntegrationCollection.Name)]
public sealed class ApresentacaoEDadoTests(PostgresFixture postgres) : IDisposable
{
    private const string Dado = "#2e6f73/#f3d48a/marmore/neon";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task PutMe_ComApresentacao_ApareceNoMeuPerfilENoDeQuemAbre()
    {
        // Arrange
        var logado = await _factory.CriarUsuarioELogarAsync();
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        var outro = await _factory.CriarUsuarioELogarAsync();
        using var clienteDoOutro = _factory.CriarClienteAutenticado(outro.AccessToken);

        // Act
        var resposta = await cliente.PutAsJsonAsync("/api/me", new
        {
            name = logado.Dados.Nome,
            nick = logado.Dados.Nick,
            bio = "  Jogo às quintas.  ",
            playsAs = "both",
            favoriteSystems = new[] { "coc", "dnd2024", "coc" },
        });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        foreach (var perfil in new[]
        {
            await cliente.GetFromJsonAsync<JsonElement>("/api/me"),
            await clienteDoOutro.GetFromJsonAsync<JsonElement>($"/api/users/{logado.Dados.Nick}"),
        })
        {
            perfil.GetProperty("bio").GetString().ShouldBe("Jogo às quintas.");
            perfil.GetProperty("playsAs").GetString().ShouldBe("both");
            perfil.GetProperty("favoriteSystems").EnumerateArray().Select(s => s.GetString()).ShouldBe(["coc", "dnd2024"]);
            perfil.GetProperty("memberSince").GetDateTimeOffset().ShouldBeGreaterThan(DateTimeOffset.UnixEpoch);
        }
    }

    [Fact]
    public async Task PutPreferences_TrocaODadoPersonalizadoPorUmPronto_GuardaOPersonalizado()
    {
        // Arrange
        var logado = await _factory.CriarUsuarioELogarAsync();
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        await cliente.PutAsJsonAsync("/api/me/preferences", new { diceColor = Dado.ToUpperInvariant().Replace("MARMORE/NEON", "marmore/neon"), trayColor = "star-blue" });

        // Act
        var resposta = await cliente.PutAsJsonAsync("/api/me/preferences", new { diceColor = "vinho", trayColor = "star-blue" });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var preferencias = (await cliente.GetFromJsonAsync<JsonElement>("/api/me")).GetProperty("preferences");
        preferencias.GetProperty("diceColor").GetString().ShouldBe("vinho");
        preferencias.GetProperty("trayColor").GetString().ShouldBe("star-blue");
        preferencias.GetProperty("customDice").GetString().ShouldBe(Dado);
    }

    [Fact]
    public async Task PutPreferences_DadosSalvos_GuardaVariosEAListaMandadaSubstitui()
    {
        // Arrange
        const string outro = "#7a1212/#f3e2b8/wood/madeira";
        var logado = await _factory.CriarUsuarioELogarAsync();
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);

        async Task<string?[]> SalvosDepoisDe(object corpo)
        {
            (await cliente.PutAsJsonAsync("/api/me/preferences", corpo)).StatusCode.ShouldBe(HttpStatusCode.OK);
            var preferencias = (await cliente.GetFromJsonAsync<JsonElement>("/api/me")).GetProperty("preferences");
            return [.. preferencias.GetProperty("savedDice").EnumerateArray().Select(d => d.GetString())];
        }

        // Act e Assert: usar um personalizado guarda; repetir ou usar um pronto não muda a lista
        (await SalvosDepoisDe(new { diceColor = Dado, trayColor = (string?)null })).ShouldBe([Dado]);
        (await SalvosDepoisDe(new { diceColor = outro, trayColor = (string?)null })).ShouldBe([Dado, outro]);
        (await SalvosDepoisDe(new { diceColor = Dado, trayColor = (string?)null })).ShouldBe([Dado, outro]);
        (await SalvosDepoisDe(new { diceColor = "vinho", trayColor = (string?)null })).ShouldBe([Dado, outro]);

        // Excluir: a lista mandada substitui a guardada
        (await SalvosDepoisDe(new { diceColor = "vinho", trayColor = (string?)null, savedDice = new[] { outro } })).ShouldBe([outro]);
    }

    [Fact]
    public async Task GetUser_OutraPessoa_MostraODadoEABandejaSemOEmail()
    {
        // Arrange
        var dono = await _factory.CriarUsuarioELogarAsync();
        using var clienteDoDono = _factory.CriarClienteAutenticado(dono.AccessToken);
        await clienteDoDono.PutAsJsonAsync("/api/me/preferences", new { diceColor = Dado, trayColor = "star-green" });
        var logado = await _factory.CriarUsuarioELogarAsync();
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);

        // Act
        var texto = await cliente.GetStringAsync($"/api/users/{dono.Dados.Nick}");

        // Assert
        var perfil = JsonDocument.Parse(texto).RootElement;
        perfil.GetProperty("diceColor").GetString().ShouldBe(Dado);
        perfil.GetProperty("trayColor").GetString().ShouldBe("star-green");
        texto.ShouldNotContain(dono.Dados.Email);
    }
}
