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

    private static object NoNovo(string id, string texto) => new { id, type = "card", x = 10.0, y = 20.0, order = 1.0, text = texto };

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
    public async Task Ponteiro_ChegaNosOutrosDaMesaESoDeQuemEntrou()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapaId = Guid.NewGuid();
        await using var doMestre = await _factory.EntrarNaCampanhaAsync(mestre, campanhaId);
        await using var doJogador = await _factory.EntrarNaCampanhaAsync(jogador, campanhaId);
        await using var semEntrar = await ConexaoNoHub.AbrirAsync(_factory, jogador.AccessToken, ConexaoNoHub.RotaDaCampanha);

        // Act
        await semEntrar.MoverPonteiroAsync(campanhaId, mapaId, 1.0, 1.0);
        await doJogador.MoverPonteiroAsync(campanhaId, mapaId, 12.5, -3.0);

        // Assert
        var evento = await doMestre.EsperarAsync("MindMapCursorMoved");
        evento.GetProperty("userId").GetGuid().ShouldBe(jogador.Id);
        evento.GetProperty("mindMapId").GetGuid().ShouldBe(mapaId);
        evento.GetProperty("x").GetDouble().ShouldBe(12.5, "só chega o de quem entrou na campanha");
        doJogador.Recebidos.ShouldNotContain(e => e.Evento == "MindMapCursorMoved");
    }

    [Fact]
    public async Task Presenca_VariasAbasContamUmaVezESaiQuandoAUltimaFecha()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapaId = Guid.NewGuid();
        await using var doMestre = await _factory.EntrarNaCampanhaAsync(mestre, campanhaId);
        await using var aba1 = await _factory.EntrarNaCampanhaAsync(jogador, campanhaId);
        var aba2 = await _factory.EntrarNaCampanhaAsync(jogador, campanhaId);
        await using var semEntrar = await ConexaoNoHub.AbrirAsync(_factory, jogador.AccessToken, ConexaoNoHub.RotaDaCampanha);
        Guid[] Quem() => [.. doMestre.Recebidos.Last(e => e.Evento == "MindMapPresenceChanged").Payload
            .GetProperty("userIds").EnumerateArray().Select(u => u.GetGuid())];
        int Avisos() => doMestre.Recebidos.Count(e => e.Evento == "MindMapPresenceChanged");
        async Task EsperarAvisosAsync(int quantos)
        {
            for (var i = 0; i < 100 && Avisos() < quantos; i++)
            {
                await Task.Delay(50);
            }

            Avisos().ShouldBe(quantos);
        }

        // Act e Assert
        await semEntrar.AbrirMapaMentalAsync(campanhaId, mapaId);
        await doMestre.AbrirMapaMentalAsync(campanhaId, mapaId);
        await EsperarAvisosAsync(1);
        Quem().ShouldBe([mestre.Id], "quem não entrou na campanha não conta");

        await aba1.AbrirMapaMentalAsync(campanhaId, mapaId);
        await aba2.AbrirMapaMentalAsync(campanhaId, mapaId);
        await EsperarAvisosAsync(3);
        Quem().ShouldBe([mestre.Id, jogador.Id], ignoreOrder: true);

        await aba1.FecharMapaMentalAsync();
        await EsperarAvisosAsync(4);
        Quem().ShouldBe([mestre.Id, jogador.Id], ignoreOrder: true);

        await aba2.DisposeAsync();
        await EsperarAvisosAsync(5);
        Quem().ShouldBe([mestre.Id]);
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

    [Fact]
    public async Task Mudar_NotaLinkEImagem_FicamNoItemEAImagemDeForaNaoEntra()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapa = await CriarMapaAsync(mestre, campanhaId);

        // Act
        var certa = await MudarAsync(jogador, mapa, ComImagem("a", jogador));
        var deFora = await MudarAsync(jogador, mapa, ComImagem("b", "https://espiao.exemplo/x.png"));

        // Assert
        certa.StatusCode.ShouldBe(HttpStatusCode.OK);
        deFora.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        var corpo = await JsonAsync(await _factory.GetAsync(mestre, mapa));
        var no = corpo.GetProperty("nodes").EnumerateArray().Single(n => n.GetProperty("id").GetString() == "a");
        no.GetProperty("note").GetString().ShouldBe("Nota de a");
        no.GetProperty("link").GetString().ShouldBe("https://exemplo.com/");
        no.GetProperty("image").GetProperty("width").GetInt32().ShouldBe(300);
    }

    [Fact]
    public async Task Apagar_ImagemSoSaiDoStorageQuandoNenhumMapaUsa()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var um = await CriarMapaAsync(mestre, campanhaId);
        var outro = await CriarMapaAsync(mestre, campanhaId);
        var imagem = ComImagem("a", jogador);
        await MudarAsync(jogador, um, imagem);
        await MudarAsync(jogador, outro, imagem);

        // Act
        await _factory.DeleteAsync(mestre, um);
        var comOOutro = _factory.Storage.Apagados.Count;
        await _factory.DeleteAsync(mestre, outro);

        // Assert
        comOOutro.ShouldBe(0);
        _factory.Storage.Apagados.ShouldHaveSingleItem().ShouldStartWith($"mindmaps/{jogador.Id}/");
    }

    [Fact]
    public async Task Comentar_TodosVeemESoOAutorOuOMestreApaga()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapa = await CriarMapaAsync(mestre, campanhaId);
        await using var doMestre = await _factory.EntrarNaCampanhaAsync(mestre, campanhaId);

        // Act
        var doJogador = await JsonAsync(await ComentarAsync(jogador, mapa, "root"));
        var doMestreCriado = await JsonAsync(await ComentarAsync(mestre, mapa, "root"));
        var emItemQueNaoExiste = await ComentarAsync(jogador, mapa, "sumiu");
        var vistos = await JsonAsync(await _factory.GetAsync(mestre, $"{mapa}/comments"));
        var jogadorNoDoMestre = await _factory.DeleteAsync(jogador, Comentario(mapa, doMestreCriado));
        var mestreNoDoJogador = await _factory.DeleteAsync(mestre, Comentario(mapa, doJogador));

        // Assert
        await doMestre.EsperarAsync("MindMapChanged", e => e.GetProperty("action").GetString() == "comments");
        emItemQueNaoExiste.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        vistos.GetArrayLength().ShouldBe(2);
        vistos[0].GetProperty("userId").GetGuid().ShouldBe(jogador.Id);
        vistos[0].GetProperty("authorName").GetString().ShouldNotBeNullOrEmpty();
        jogadorNoDoMestre.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        mestreNoDoJogador.StatusCode.ShouldBe(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task Versoes_ApagarMuitoGuardaAVersaoEDaParaVoltar()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapa = await CriarMapaAsync(mestre, campanhaId);
        string[] ids = ["a", "b", "c", "d", "e"];
        await MudarAsync(jogador, mapa, [.. ids.Select(id => NoNovo(id, id))]);
        await EnviarAsync(HttpMethod.Post, jogador, $"{mapa}/changes", new { removed = ids });

        // Act
        var versoes = await JsonAsync(await _factory.GetAsync(jogador, $"{mapa}/versions"));
        var versao = $"{mapa}/versions/{versoes[0].GetProperty("id").GetGuid()}";
        var previa = await JsonAsync(await _factory.GetAsync(jogador, versao));
        var volta = await _factory.PostAsync(jogador, $"{versao}/restore");

        // Assert
        versoes.GetArrayLength().ShouldBe(1);
        versoes[0].GetProperty("nodeCount").GetInt32().ShouldBe(6);
        previa.GetProperty("nodes").GetArrayLength().ShouldBe(6);
        volta.StatusCode.ShouldBe(HttpStatusCode.OK);
        (await TextosAsync(mestre, mapa)).Count.ShouldBe(6);
    }

    [Fact]
    public async Task Travado_JogadorNaoComentaNemVoltaVersaoMasLe()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var mapa = await CriarMapaAsync(mestre, campanhaId);
        await EnviarAsync(HttpMethod.Patch, mestre, mapa, new { locked = true });

        // Act
        var comentario = await ComentarAsync(jogador, mapa, "root");
        var volta = await _factory.PostAsync(jogador, $"{mapa}/versions/{Guid.NewGuid()}/restore");
        var leitura = await _factory.GetAsync(jogador, $"{mapa}/comments");

        // Assert
        comentario.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        volta.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        leitura.StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    private object ComImagem(string id, UsuarioLogado dono) =>
        ComImagem(id, _factory.Storage.ObterUrlPublica($"mindmaps/{dono.Id}/{Guid.NewGuid()}.png"));

    private static object ComImagem(string id, string url) => new
    {
        id,
        type = "card",
        x = 0.0,
        y = 0.0,
        order = 1.0,
        text = id,
        note = $"Nota de {id}",
        link = "https://exemplo.com/",
        image = new { url, width = 300, height = 200 },
    };

    private Task<HttpResponseMessage> ComentarAsync(UsuarioLogado logado, string mapa, string nodeId) =>
        EnviarAsync(HttpMethod.Post, logado, $"{mapa}/comments", new { nodeId, text = "Quem é?" });

    private static string Comentario(string mapa, JsonElement comentario) => $"{mapa}/comments/{comentario.GetProperty("id").GetGuid()}";

    private static Task<JsonElement> JsonAsync(HttpResponseMessage resposta) => resposta.Content.ReadFromJsonAsync<JsonElement>();
}
