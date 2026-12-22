using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Campanhas.TempoReal;
using RPGuild.IntegrationTests.Infra;
using RPGuild.IntegrationTests.Notificacoes;

namespace RPGuild.IntegrationTests.Documentos;

[Collection(IntegrationCollection.Name)]
public sealed class QuemVeODocumentoTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private sealed record Mesa(UsuarioLogado Mestre, UsuarioLogado Dono, UsuarioLogado Escolhido, UsuarioLogado Outro, Guid CampanhaId);

    private async Task<Mesa> MesaAsync()
    {
        var (mestre, dono) = await _factory.CriarDoisUsuariosLogadosAsync();
        var (escolhido, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        foreach (var jogador in new[] { dono, escolhido, outro })
        {
            await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        }

        return new Mesa(mestre, dono, escolhido, outro, campanha.Id);
    }

    private async Task<HttpResponseMessage> EnviarAsync(HttpMethod metodo, UsuarioLogado logado, string url, object? corpo = null)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        using var pedido = new HttpRequestMessage(metodo, url) { Content = corpo is null ? null : JsonContent.Create(corpo) };
        return await cliente.SendAsync(pedido);
    }

    private static async Task<JsonElement> CorpoAsync(HttpResponseMessage resposta)
    {
        resposta.StatusCode.ShouldBeOneOf(HttpStatusCode.OK, HttpStatusCode.Created);
        return await resposta.Content.ReadFromJsonAsync<JsonElement>();
    }

    private static string Url(Guid id) => $"/api/documents/{id}";

    private async Task<Guid> CriarAsync(UsuarioLogado dono, Guid campanhaId, Guid? folderId = null) =>
        (await CorpoAsync(await EnviarAsync(
            HttpMethod.Post, dono, $"/api/campaigns/{campanhaId}/documents", new { title = "Segredo", folderId }))).GetProperty("id").GetGuid();

    private Task<HttpResponseMessage> SalvarAsync(
        UsuarioLogado dono, Guid id, Guid[]? viewerIds, string visibility = "private", Guid? folderId = null) =>
        EnviarAsync(
            HttpMethod.Put,
            dono,
            Url(id),
            new { title = "Segredo", content = new { type = "doc", content = Array.Empty<object>() }, visibility, folderId, viewerIds });

    private async Task<HttpStatusCode> AbrirAsync(UsuarioLogado logado, Guid id) => (await _factory.GetAsync(logado, Url(id))).StatusCode;

    private async Task<List<JsonElement>> DosOutrosAsync(UsuarioLogado logado, Guid campanhaId)
    {
        var arvore = await CorpoAsync(await _factory.GetAsync(logado, $"/api/campaigns/{campanhaId}/documents/tree"));
        return [.. arvore.GetProperty("others").EnumerateArray().SelectMany(g => g.GetProperty("documents").EnumerateArray())];
    }

    private async Task<int> ContagemAsync(UsuarioLogado logado, Guid campanhaId) =>
        (await CorpoAsync(await _factory.GetAsync(logado, $"/api/campaigns/{campanhaId}")))
            .GetProperty("stats").GetProperty("documents").GetInt32();

    private static Guid[] Quem(JsonElement documento) =>
        [.. documento.GetProperty("viewerIds").EnumerateArray().Select(id => id.GetGuid())];

    [Fact]
    public async Task Privado_SoOEscolhidoEOMestreVeem()
    {
        // Arrange
        var mesa = await MesaAsync();
        var id = await CriarAsync(mesa.Dono, mesa.CampanhaId);
        (await AbrirAsync(mesa.Escolhido, id)).ShouldBe(HttpStatusCode.NotFound);

        // Act
        var salvo = await CorpoAsync(await SalvarAsync(mesa.Dono, id, [mesa.Escolhido.Id]));

        // Assert
        salvo.GetProperty("visibility").GetString().ShouldBe("private");
        Quem(salvo).ShouldBe([mesa.Escolhido.Id]);
        (await AbrirAsync(mesa.Escolhido, id)).ShouldBe(HttpStatusCode.OK);
        (await AbrirAsync(mesa.Mestre, id)).ShouldBe(HttpStatusCode.OK);
        (await AbrirAsync(mesa.Outro, id)).ShouldBe(HttpStatusCode.NotFound);

        var visto = (await DosOutrosAsync(mesa.Escolhido, mesa.CampanhaId)).ShouldHaveSingleItem();
        visto.GetProperty("id").GetGuid().ShouldBe(id);
        visto.GetProperty("shared").GetBoolean().ShouldBeTrue();
        (await DosOutrosAsync(mesa.Outro, mesa.CampanhaId)).ShouldBeEmpty();
        (await ContagemAsync(mesa.Escolhido, mesa.CampanhaId)).ShouldBe(1);
        (await ContagemAsync(mesa.Outro, mesa.CampanhaId)).ShouldBe(0);
    }

    [Fact]
    public async Task Escolhido_SoLeENaoSabeQuemMaisVe()
    {
        // Arrange
        var mesa = await MesaAsync();
        var id = await CriarAsync(mesa.Dono, mesa.CampanhaId);
        await SalvarAsync(mesa.Dono, id, [mesa.Escolhido.Id, mesa.Outro.Id]);

        // Act
        var lido = await CorpoAsync(await _factory.GetAsync(mesa.Escolhido, Url(id)));
        var salvar = await SalvarAsync(mesa.Escolhido, id, []);
        var excluir = await EnviarAsync(HttpMethod.Delete, mesa.Escolhido, Url(id));
        var salvarDoMestre = await SalvarAsync(mesa.Mestre, id, []);

        // Assert
        lido.GetProperty("canEdit").GetBoolean().ShouldBeFalse();
        lido.GetProperty("viewerIds").ValueKind.ShouldBe(JsonValueKind.Null);
        salvar.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        excluir.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        salvarDoMestre.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        Quem(await CorpoAsync(await _factory.GetAsync(mesa.Mestre, Url(id)))).ShouldBe([mesa.Escolhido.Id, mesa.Outro.Id], ignoreOrder: true);
    }

    [Fact]
    public async Task Salvar_TirarSemListaEPublico()
    {
        // Arrange
        var mesa = await MesaAsync();
        var id = await CriarAsync(mesa.Dono, mesa.CampanhaId);
        await SalvarAsync(mesa.Dono, id, [mesa.Escolhido.Id]);

        // Act & Assert: sem viewerIds (o site antigo), a lista fica como está.
        Quem(await CorpoAsync(await SalvarAsync(mesa.Dono, id, null))).ShouldBe([mesa.Escolhido.Id]);

        // Tirado da lista, deixa de ver.
        Quem(await CorpoAsync(await SalvarAsync(mesa.Dono, id, []))).ShouldBeEmpty();
        (await AbrirAsync(mesa.Escolhido, id)).ShouldBe(HttpStatusCode.NotFound);

        // Público: a lista esvazia, e voltar para privado não devolve o acesso.
        await SalvarAsync(mesa.Dono, id, [mesa.Escolhido.Id]);
        Quem(await CorpoAsync(await SalvarAsync(mesa.Dono, id, [mesa.Escolhido.Id], "public"))).ShouldBeEmpty();
        (await AbrirAsync(mesa.Outro, id)).ShouldBe(HttpStatusCode.OK);
        await SalvarAsync(mesa.Dono, id, null);
        (await AbrirAsync(mesa.Escolhido, id)).ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Salvar_IgnoraQuemNaoEJogadorDaCampanha()
    {
        // Arrange
        var mesa = await MesaAsync();
        var (deFora, _) = await _factory.CriarDoisUsuariosLogadosAsync();
        var id = await CriarAsync(mesa.Dono, mesa.CampanhaId);

        // Act
        var salvo = await CorpoAsync(await SalvarAsync(mesa.Dono, id, [deFora.Id, mesa.Mestre.Id, mesa.Dono.Id, mesa.Escolhido.Id]));

        // Assert
        Quem(salvo).ShouldBe([mesa.Escolhido.Id]);
        (await AbrirAsync(deFora, id)).ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Salvar_AvisaSoQuemEntrouNaLista()
    {
        // Arrange
        var mesa = await MesaAsync();
        var id = await CriarAsync(mesa.Dono, mesa.CampanhaId);

        // Act
        await SalvarAsync(mesa.Dono, id, [mesa.Escolhido.Id]);
        await SalvarAsync(mesa.Dono, id, [mesa.Escolhido.Id]);

        // Assert
        var avisos = await CorpoAsync(await _factory.ListarAsync(mesa.Escolhido));
        avisos.GetProperty("items").EnumerateArray()
            .Count(n => n.GetProperty("type").GetString() == "document_shared").ShouldBe(1);
        var doOutro = await CorpoAsync(await _factory.ListarAsync(mesa.Outro));
        doOutro.GetProperty("items").EnumerateArray()
            .ShouldNotContain(n => n.GetProperty("type").GetString() == "document_shared");
    }

    [Fact]
    public async Task TempoReal_QuemEntraEQuemSaiDaListaRecebemEOsOutrosNao()
    {
        // Arrange
        var mesa = await MesaAsync();
        var pasta = (await CorpoAsync(await EnviarAsync(
            HttpMethod.Post, mesa.Dono, $"/api/campaigns/{mesa.CampanhaId}/folders", new { name = "Pasta" }))).GetProperty("id").GetGuid();
        var id = await CriarAsync(mesa.Dono, mesa.CampanhaId, pasta);
        await using var doEscolhido = await _factory.EntrarNaCampanhaAsync(mesa.Escolhido, mesa.CampanhaId);
        await using var doOutro = await _factory.EntrarNaCampanhaAsync(mesa.Outro, mesa.CampanhaId);
        bool DesteDocumento(JsonElement e, string acao) =>
            e.GetProperty("itemId").GetGuid() == id && e.GetProperty("action").GetString() == acao;

        // Act & Assert
        await SalvarAsync(mesa.Dono, id, [mesa.Escolhido.Id], folderId: pasta);
        await doEscolhido.EsperarAsync("DocumentChanged", e => DesteDocumento(e, "updated"));

        // Excluir a pasta também avisa quem via o documento de dentro.
        await EnviarAsync(HttpMethod.Delete, mesa.Dono, $"/api/folders/{pasta}");
        await doEscolhido.EsperarAsync("DocumentChanged", e => DesteDocumento(e, "deleted"));
        doOutro.Recebidos.ShouldNotContain(e => e.Evento == "DocumentChanged");
    }

    [Fact]
    public async Task Remocao_QuemVoltaNaoVeOQueFoiCompartilhadoAntes()
    {
        // Arrange
        var mesa = await MesaAsync();
        var id = await CriarAsync(mesa.Dono, mesa.CampanhaId);
        await SalvarAsync(mesa.Dono, id, [mesa.Escolhido.Id, mesa.Outro.Id]);

        // Act
        var remocao = await EnviarAsync(
            HttpMethod.Post,
            mesa.Mestre,
            $"/api/campaigns/{mesa.CampanhaId}/members/{mesa.Escolhido.Id}/removal",
            new { characters = Array.Empty<object>(), documents = "transfer" });
        remocao.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        await _factory.AdicionarJogadorAsync(mesa.CampanhaId, mesa.Escolhido);

        // Assert
        (await AbrirAsync(mesa.Escolhido, id)).ShouldBe(HttpStatusCode.NotFound);
        (await AbrirAsync(mesa.Outro, id)).ShouldBe(HttpStatusCode.OK);
    }
}
