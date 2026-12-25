using System.Net;
using System.Text;
using System.Text.Json;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Fichas;

[Collection(IntegrationCollection.Name)]
public sealed class PersonagensProntosTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Criar_ProntaPorJogador_Retorna403()
    {
        var (campanha, _, ana, _) = await MesaAsync();

        (await CriarAsync(ana, campanha, pronta: true)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Desligada_JogadorNaoVeNemEscolhe()
    {
        var (campanha, mestre, ana, _) = await MesaAsync();
        var ficha = await ProntaAsync(mestre, campanha);

        (await ProntasAsync(ana, campanha)).GetArrayLength().ShouldBe(0);
        (await ProntasAsync(mestre, campanha)).GetArrayLength().ShouldBe(1);
        (await _factory.GetAsync(ana, Ficha(ficha))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.PostAsync(ana, Ficha(ficha, "take"))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task LigadaSoParaAlguns_SoOsEscolhidosVeem()
    {
        var (campanha, mestre, ana, bia) = await MesaAsync();
        var ficha = await ProntaAsync(mestre, campanha);
        await LigarAsync(mestre, ficha, [ana.Id]);

        (await ProntasAsync(ana, campanha))[0].GetProperty("summary").GetProperty("identity").GetProperty("speciesText").GetString().ShouldBe("Elfo");
        (await _factory.GetAsync(ana, Ficha(ficha))).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await _factory.GetAsync(ana, Ficha(ficha, "layout"))).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await PatchAsync(ana, ficha, """{"data":{"hp":{"current":1}}}""")).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await ProntasAsync(bia, campanha)).GetArrayLength().ShouldBe(0);
        (await _factory.GetAsync(bia, Ficha(ficha))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.PostAsync(bia, Ficha(ficha, "take"))).StatusCode.ShouldBe(HttpStatusCode.NotFound);

        var estranho = await _factory.CriarUsuarioELogarAsync();
        await LigarAsync(mestre, ficha, null);
        (await _factory.GetAsync(bia, Ficha(ficha))).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await _factory.GetAsync(estranho, Ficha(ficha))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.PostAsync(estranho, Ficha(ficha, "take"))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Escolher_TrocaODonoSemCopia_EOsOutrosVeemQuemEscolheu()
    {
        var (campanha, mestre, ana, bia) = await MesaAsync();
        var ficha = await ProntaAsync(mestre, campanha);
        await LigarAsync(mestre, ficha, null);

        (await _factory.PostAsync(ana, Ficha(ficha, "take"))).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        var aberta = await JsonAsync(await _factory.GetAsync(ana, Ficha(ficha)));
        aberta.GetProperty("canEdit").GetBoolean().ShouldBeTrue();
        aberta.GetProperty("isReady").GetBoolean().ShouldBeTrue();
        aberta.GetProperty("isNpc").GetBoolean().ShouldBeFalse();
        (await ProntasAsync(bia, campanha))[0].GetProperty("takenBy").GetProperty("userId").GetGuid().ShouldBe(ana.Id);
        (await _factory.GetAsync(bia, Ficha(ficha))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.PostAsync(bia, Ficha(ficha, "take"))).StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await LigarSemConferirAsync(mestre, ficha, null)).StatusCode.ShouldBe(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Escolher_DuasAoMesmoTempo_FicaSoComUma()
    {
        var (campanha, mestre, ana, _) = await MesaAsync();
        var uma = await ProntaAsync(mestre, campanha);
        var outra = await ProntaAsync(mestre, campanha);
        await LigarAsync(mestre, uma, null);
        await LigarAsync(mestre, outra, null);

        var respostas = await Task.WhenAll(
            _factory.PostAsync(ana, Ficha(uma, "take")), _factory.PostAsync(ana, Ficha(outra, "take")));

        respostas.Select(r => r.StatusCode).Order().ShouldBe([HttpStatusCode.NoContent, HttpStatusCode.Conflict]);
    }

    [Fact]
    public async Task Escolher_DoisJogadoresAoMesmoTempo_SoUmFica()
    {
        var (campanha, mestre, ana, bia) = await MesaAsync();
        var ficha = await ProntaAsync(mestre, campanha);
        await LigarAsync(mestre, ficha, null);

        var respostas = await Task.WhenAll(
            _factory.PostAsync(ana, Ficha(ficha, "take")), _factory.PostAsync(bia, Ficha(ficha, "take")));

        respostas.Select(r => r.StatusCode).Order().ShouldBe([HttpStatusCode.NoContent, HttpStatusCode.Conflict]);
    }

    [Fact]
    public async Task ComOJogador_AFichaEDele()
    {
        var (campanha, mestre, ana, _) = await MesaAsync();
        var ficha = await ProntaAsync(mestre, campanha);
        await LigarAsync(mestre, ficha, null);
        await _factory.PostAsync(ana, Ficha(ficha, "take"));

        (await PatchAsync(ana, ficha, """{"name":"Novo nome","data":{"abilities":{"base":{"str":20}},"identity":{"speciesText":"Anão"}},"notes":{"text":"oi"}}"""))
            .StatusCode.ShouldBe(HttpStatusCode.OK);
        // Para o mestre, vale o mesmo que na ficha de qualquer jogador.
        (await PatchAsync(mestre, ficha, """{"name":"Outro"}""")).StatusCode.ShouldBe(HttpStatusCode.Forbidden);

        // Excluir levaria embora um personagem que volta para o mestre.
        using var cliente = _factory.CriarClienteAutenticado(ana.AccessToken);
        var excluir = await cliente.SendAsync(new HttpRequestMessage(HttpMethod.Delete, Ficha(ficha))
        {
            Content = new StringContent("""{"confirmName":"Novo nome","confirmPhrase":"desejo excluir a ficha"}""", Encoding.UTF8, "application/json"),
        });
        excluir.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task LigarVarias_SoAsLivresDaCampanha_EMantemQuemVe()
    {
        var (campanha, mestre, ana, bia) = await MesaAsync();
        var uma = await ProntaAsync(mestre, campanha);
        var outra = await ProntaAsync(mestre, campanha);
        var npc = await IdAsync(await CriarAsync(mestre, campanha, pronta: false));
        var escolhida = await ProntaAsync(mestre, campanha);
        await LigarAsync(mestre, escolhida, null);
        await _factory.PostAsync(ana, Ficha(escolhida, "take"));
        await LigarAsync(mestre, uma, [ana.Id]);

        Guid[] todas = [uma, outra, npc, escolhida, Guid.NewGuid()];
        (await LigarVariasAsync(ana, campanha, todas, true)).ShouldBe(HttpStatusCode.Forbidden);
        (await LigarVariasAsync(mestre, campanha, [], true)).ShouldBe(HttpStatusCode.BadRequest);

        (await LigarVariasAsync(mestre, campanha, todas, false)).ShouldBe(HttpStatusCode.NoContent);
        (await ProntasAsync(bia, campanha)).EnumerateArray().Select(p => p.GetProperty("id").GetGuid()).ShouldBe([escolhida]);

        (await LigarVariasAsync(mestre, campanha, todas, true)).ShouldBe(HttpStatusCode.NoContent);
        (await ProntasAsync(ana, campanha)).GetArrayLength().ShouldBe(3);
        (await ProntasAsync(bia, campanha)).EnumerateArray().Select(p => p.GetProperty("id").GetGuid()).ShouldBe([outra, escolhida], ignoreOrder: true);
    }

    [Fact]
    public async Task LigarVarias_DeOutraCampanha_NaoMuda()
    {
        var (campanha, mestre, _, _) = await MesaAsync();
        var outraCampanha = await _factory.CriarCampanhaAsync(mestre);
        var ficha = await ProntaAsync(mestre, campanha);

        (await LigarVariasAsync(mestre, outraCampanha.Id, [ficha], true)).ShouldBe(HttpStatusCode.NoContent);

        (await ProntasAsync(mestre, campanha))[0].GetProperty("available").GetBoolean().ShouldBeFalse();
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Devolver_VoltaParaOMestreComoEstaEDesligada(bool peloMestre)
    {
        var (campanha, mestre, ana, bia) = await MesaAsync();
        var ficha = await ProntaAsync(mestre, campanha);
        await LigarAsync(mestre, ficha, null);
        await _factory.PostAsync(ana, Ficha(ficha, "take"));
        await PatchAsync(ana, ficha, """{"data":{"hp":{"current":3}}}""");

        (await _factory.PostAsync(bia, Ficha(ficha, "return"))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.PostAsync(peloMestre ? mestre : ana, Ficha(ficha, "return"))).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        var aberta = await JsonAsync(await _factory.GetAsync(mestre, Ficha(ficha)));
        aberta.GetProperty("canEdit").GetBoolean().ShouldBeTrue();
        aberta.GetProperty("data").GetProperty("hp").GetProperty("current").GetInt32().ShouldBe(3);
        (await ProntasAsync(mestre, campanha))[0].GetProperty("available").GetBoolean().ShouldBeFalse();
        (await _factory.GetAsync(ana, Ficha(ficha))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.PostAsync(mestre, Ficha(ficha, "return"))).StatusCode.ShouldBe(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Disponibilizar_NpcExistente_ViraProntaEVolta()
    {
        var (campanha, mestre, ana, _) = await MesaAsync();
        var npc = await IdAsync(await CriarAsync(mestre, campanha, pronta: false));

        await LigarAsync(mestre, npc, null);
        (await ProntasAsync(ana, campanha)).GetArrayLength().ShouldBe(1);

        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);
        (await cliente.PutAsJsonAsync(Ficha(npc, "ready"), new { pronta = false, disponivel = true })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await ProntasAsync(ana, campanha)).GetArrayLength().ShouldBe(0);
        (await ProntasAsync(mestre, campanha)).GetArrayLength().ShouldBe(0);
    }

    private async Task<HttpStatusCode> LigarVariasAsync(UsuarioLogado quem, Guid campanha, Guid[] fichas, bool ligar)
    {
        using var cliente = _factory.CriarClienteAutenticado(quem.AccessToken);
        var resposta = await cliente.PutAsJsonAsync(
            $"/api/campaigns/{campanha}/ready-characters", new { fichas, disponivel = ligar });
        return resposta.StatusCode;
    }

    private static string Ficha(Guid id, string? acao = null) => $"/api/characters/{id}" + (acao is null ? "" : $"/{acao}");

    private async Task<HttpResponseMessage> CriarAsync(UsuarioLogado dono, Guid campanha, bool pronta)
    {
        using var cliente = _factory.CriarClienteAutenticado(dono.AccessToken);
        return await cliente.PostAsync($"/api/campaigns/{campanha}/characters", new StringContent(
            """{"name":"Personagem","isReady":PRONTA,"data":{"system":"dnd2024","identity":{"speciesText":"Elfo"},"abilities":{"base":{"str":10}}}}"""
                .Replace("PRONTA", pronta ? "true" : "false", StringComparison.Ordinal),
            Encoding.UTF8, "application/json"));
    }

    private async Task<Guid> ProntaAsync(UsuarioLogado mestre, Guid campanha) => await IdAsync(await CriarAsync(mestre, campanha, pronta: true));

    private static async Task<Guid> IdAsync(HttpResponseMessage resposta)
    {
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        return (await JsonAsync(resposta)).GetProperty("id").GetGuid();
    }

    private async Task<HttpResponseMessage> LigarSemConferirAsync(UsuarioLogado mestre, Guid ficha, Guid[]? para)
    {
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);
        return await cliente.PutAsJsonAsync(Ficha(ficha, "ready"), new { pronta = true, disponivel = true, visivelPara = para });
    }

    private async Task LigarAsync(UsuarioLogado mestre, Guid ficha, Guid[]? para) =>
        (await LigarSemConferirAsync(mestre, ficha, para)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

    private async Task<HttpResponseMessage> PatchAsync(UsuarioLogado logado, Guid ficha, string patch)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PatchAsync(Ficha(ficha), new StringContent(patch, Encoding.UTF8, "application/merge-patch+json"));
    }

    private async Task<JsonElement> ProntasAsync(UsuarioLogado logado, Guid campanha) =>
        await JsonAsync(await _factory.GetAsync(logado, $"/api/campaigns/{campanha}/ready-characters"));

    private static async Task<JsonElement> JsonAsync(HttpResponseMessage resposta)
    {
        using var documento = JsonDocument.Parse(await resposta.Content.ReadAsStringAsync());
        return documento.RootElement.Clone();
    }

    private async Task<(Guid Campanha, UsuarioLogado Mestre, UsuarioLogado Ana, UsuarioLogado Bia)> MesaAsync()
    {
        var (mestre, ana) = await _factory.CriarDoisUsuariosLogadosAsync();
        var bia = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, ana);
        await _factory.AdicionarJogadorAsync(campanha.Id, bia);
        return (campanha.Id, mestre, ana, bia);
    }
}
