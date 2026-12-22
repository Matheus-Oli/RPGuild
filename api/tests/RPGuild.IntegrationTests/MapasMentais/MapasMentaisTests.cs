using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Campanhas.TempoReal;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.MapasMentais;

[Collection(IntegrationCollection.Name)]
public sealed class MapasMentaisTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private static string Mapas(Guid campanhaId) => $"/api/campaigns/{campanhaId}/mind-maps";

    private static object NoNovo(string id, string texto) => new { id, parentId = "root", order = 1.0, text = texto };

    private async Task<(UsuarioLogado Mestre, UsuarioLogado Jogador, Guid CampanhaId)> MesaAsync()
    {
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        return (mestre, jogador, campanha.Id);
    }

    private async Task<HttpResponseMessage> EnviarAsync(HttpMethod metodo, UsuarioLogado logado, string url, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        using var pedido = new HttpRequestMessage(metodo, url) { Content = JsonContent.Create(corpo) };
        return await cliente.SendAsync(pedido);
    }

    private async Task<string> CriarMapaAsync(UsuarioLogado logado, Guid campanhaId)
    {
        var resposta = await EnviarAsync(HttpMethod.Post, logado, Mapas(campanhaId), new { name = "Facções" });
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        var mapa = await resposta.Content.ReadFromJsonAsync<JsonElement>();
        return $"{Mapas(campanhaId)}/{mapa.GetProperty("id").GetGuid()}";
    }

    private Task<HttpResponseMessage> MudarAsync(UsuarioLogado logado, string mapa, params object[] nos) =>
        EnviarAsync(HttpMethod.Post, logado, $"{mapa}/changes", new { nodes = nos, links = Array.Empty<object>(), removed = Array.Empty<string>() });

    private async Task<List<string?>> TextosAsync(UsuarioLogado logado, string mapa)
    {
        var resposta = await _factory.GetAsync(logado, mapa);
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var corpo = await resposta.Content.ReadFromJsonAsync<JsonElement>();
        return [.. corpo.GetProperty("nodes").EnumerateArray().Select(n => n.GetProperty("text").GetString())];
    }

    [Fact]
    public async Task Mudar_MestreEJogadorAoMesmoTempo_FicaOQueOsDoisFizeram()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapa = await CriarMapaAsync(jogador, campanhaId);

        // Act
        var respostas = await Task.WhenAll(
            MudarAsync(mestre, mapa, NoNovo("a", "Culto")),
            MudarAsync(jogador, mapa, NoNovo("b", "Polícia")));

        // Assert
        respostas.ShouldAllBe(r => r.StatusCode == HttpStatusCode.OK);
        var textos = await TextosAsync(mestre, mapa);
        textos.ShouldContain("Culto");
        textos.ShouldContain("Polícia");
    }

    [Fact]
    public async Task Mudar_Jogador_OMestreRecebeAMudanca()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapa = await CriarMapaAsync(mestre, campanhaId);
        await using var doMestre = await _factory.EntrarNaCampanhaAsync(mestre, campanhaId);

        // Act
        await MudarAsync(jogador, mapa, NoNovo("a", "Culto"));

        // Assert
        var evento = await doMestre.EsperarAsync("MindMapChanged", e => e.GetProperty("action").GetString() == "content");
        evento.GetProperty("change").GetProperty("nodes")[0].GetProperty("text").GetString().ShouldBe("Culto");
    }

    [Fact]
    public async Task Travado_SoOMestreMuda()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapa = await CriarMapaAsync(jogador, campanhaId);

        // Act
        var travaDoJogador = await EnviarAsync(HttpMethod.Patch, jogador, mapa, new { locked = true });
        var travaDoMestre = await EnviarAsync(HttpMethod.Patch, mestre, mapa, new { locked = true });
        var doJogador = await MudarAsync(jogador, mapa, NoNovo("a", "Do jogador"));
        var nomeDoJogador = await EnviarAsync(HttpMethod.Patch, jogador, mapa, new { name = "Outro" });
        var doMestre = await MudarAsync(mestre, mapa, NoNovo("b", "Do mestre"));

        // Assert
        travaDoJogador.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        travaDoMestre.StatusCode.ShouldBe(HttpStatusCode.OK);
        doJogador.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        nomeDoJogador.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        doMestre.StatusCode.ShouldBe(HttpStatusCode.OK);
        var textos = await TextosAsync(jogador, mapa);
        textos.ShouldContain("Do mestre");
        textos.ShouldNotContain("Do jogador");
    }

    [Fact]
    public async Task Apagar_SoOMestre()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapa = await CriarMapaAsync(jogador, campanhaId);

        // Act
        var doJogador = await _factory.DeleteAsync(jogador, mapa);
        var doMestre = await _factory.DeleteAsync(mestre, mapa);

        // Assert
        doJogador.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        doMestre.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await _factory.GetAsync(mestre, mapa)).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task QuemNaoEDaMesa_NaoVeNemMuda()
    {
        // Arrange
        var (mestre, deFora) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var outra = await _factory.CriarCampanhaAsync(deFora);
        var mapa = await CriarMapaAsync(mestre, campanha.Id);
        var pelaOutra = mapa.Replace(campanha.Id.ToString(), outra.Id.ToString(), StringComparison.Ordinal);

        // Act
        var lista = await _factory.GetAsync(deFora, Mapas(campanha.Id));
        var leitura = await _factory.GetAsync(deFora, mapa);
        var mudanca = await MudarAsync(deFora, mapa, NoNovo("a", "Intruso"));
        var leituraPelaOutra = await _factory.GetAsync(deFora, pelaOutra);

        // Assert
        lista.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        leitura.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        mudanca.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        leituraPelaOutra.StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }
}
