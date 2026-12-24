using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Campanhas.Convites;
using RPGuild.IntegrationTests.Infra;
using RPGuild.IntegrationTests.Taberna;

namespace RPGuild.IntegrationTests.Conversas;

/// <summary>
/// O que se faz com uma mensagem na conversa: editar, reagir, responder, mencionar, fixar, buscar e mandar cartões.
/// </summary>
[Collection(IntegrationCollection.Name)]
public sealed class MensagensTests(PostgresFixture postgres) : IDisposable
{
    private const string Raiz = "/api/conversations";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private static string Mensagens(Guid id) => $"{Raiz}/{id}/messages";

    private async Task<HttpResponseMessage> EnviarAsync(HttpMethod metodo, UsuarioLogado quem, string url, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(quem.AccessToken);
        using var pedido = new HttpRequestMessage(metodo, url) { Content = JsonContent.Create(corpo) };
        return await cliente.SendAsync(pedido);
    }

    private Task<HttpResponseMessage> PutAsync(UsuarioLogado quem, string url, object corpo) => EnviarAsync(HttpMethod.Put, quem, url, corpo);

    private static async Task<JsonElement> LerAsync(HttpResponseMessage resposta)
    {
        resposta.StatusCode.ShouldBeOneOf(HttpStatusCode.OK, HttpStatusCode.Created);
        return await resposta.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<Guid> EscreverAsync(UsuarioLogado quem, Guid conversa, string text, Guid? replyToId = null) =>
        (await LerAsync(await EnviarAsync(HttpMethod.Post, quem, Mensagens(conversa), new { text, replyToId }))).GetProperty("id").GetGuid();

    private Task<HttpResponseMessage> MandarAsync(UsuarioLogado quem, Guid conversa, string type, Guid id) =>
        EnviarAsync(HttpMethod.Post, quem, Mensagens(conversa), new { card = new { type, id } });

    private async Task<List<JsonElement>> ItensAsync(UsuarioLogado quem, string url) =>
        [.. (await LerAsync(await _factory.GetAsync(quem, url))).GetProperty("items").EnumerateArray()];

    private async Task<JsonElement> UltimaAsync(UsuarioLogado quem, Guid conversa) => (await ItensAsync(quem, Mensagens(conversa)))[0];

    private async Task<(UsuarioLogado A, UsuarioLogado B, UsuarioLogado C, Guid Grupo)> GrupoAsync()
    {
        var u = await _factory.CriarUsuariosLogadosAsync(3);
        await _factory.TornarAmigosAsync(u[0], u[1]);
        await _factory.TornarAmigosAsync(u[0], u[2]);
        var grupo = await LerAsync(await EnviarAsync(HttpMethod.Post, u[0], $"{Raiz}/groups", new { name = "Mesa de sexta", userIds = new[] { u[1].Id } }));
        return (u[0], u[1], u[2], grupo.GetProperty("id").GetGuid());
    }

    [Fact]
    public async Task Editar_SoOAutor_ETodosVeemQueFoiEditada()
    {
        var (a, b, _, grupo) = await GrupoAsync();
        var mensagem = await EscreverAsync(a, grupo, "sexta as 19h");
        await using var hub = await ConexaoNoHub.AbrirAsync(_factory, b.AccessToken);
        var url = $"{Mensagens(grupo)}/{mensagem}";

        (await PutAsync(b, url, new { text = "sábado" })).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await PutAsync(a, url, new { text = "  " })).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await LerAsync(await PutAsync(a, url, new { text = " sexta às 20h " }))).GetProperty("text").GetString().ShouldBe("sexta às 20h");

        var evento = await hub.EsperarAsync("ConversationMessageChanged");
        evento.GetProperty("conversationId").GetGuid().ShouldBe(grupo);
        var vista = await UltimaAsync(b, grupo);
        vista.GetProperty("text").GetString().ShouldBe("sexta às 20h");
        vista.GetProperty("editedAt").ValueKind.ShouldBe(JsonValueKind.String);

        await _factory.DeleteAsync(a, url);
        (await PutAsync(a, url, new { text = "voltei" })).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Reagir_UmaPorPessoa_TrocaETira()
    {
        var (a, b, c, grupo) = await GrupoAsync();
        var mensagem = await EscreverAsync(a, grupo, "crítico!");
        var url = $"{Mensagens(grupo)}/{mensagem}/reaction";

        (await PutAsync(b, url, new { emoji = "🎲" })).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await PutAsync(a, url, new { emoji = "👨‍👩‍👧" })).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await PutAsync(b, url, new { emoji = "❤️" })).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await PutAsync(b, url, new { emoji = "oi" })).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await PutAsync(c, url, new { emoji = "🎲" })).StatusCode.ShouldBe(HttpStatusCode.NotFound);

        var reacoes = (await UltimaAsync(a, grupo)).GetProperty("reactions").EnumerateArray()
            .ToDictionary(r => r.GetProperty("userId").GetGuid(), r => r.GetProperty("emoji").GetString());
        reacoes.ShouldBe(new Dictionary<Guid, string?> { [a.Id] = "👨‍👩‍👧", [b.Id] = "❤️" }, ignoreOrder: true);

        await PutAsync(b, url, new { emoji = (string?)null });
        (await UltimaAsync(a, grupo)).GetProperty("reactions").GetArrayLength().ShouldBe(1);
        await _factory.DeleteAsync(a, $"{Mensagens(grupo)}/{mensagem}");
        (await UltimaAsync(a, grupo)).GetProperty("reactions").GetArrayLength().ShouldBe(0);
    }

    [Fact]
    public async Task Responder_QuemEntrouDepois_NaoRecebeOTrechoAntigo()
    {
        var (a, b, c, grupo) = await GrupoAsync();
        var antiga = await EscreverAsync(b, grupo, "segredo antigo");
        await EnviarAsync(HttpMethod.Post, a, $"{Raiz}/{grupo}/members", new { userIds = new[] { c.Id } });
        await using var hubDeB = await ConexaoNoHub.AbrirAsync(_factory, b.AccessToken);
        await using var hubDeC = await ConexaoNoHub.AbrirAsync(_factory, c.AccessToken);

        await EscreverAsync(a, grupo, "isso mesmo", antiga);

        var paraB = (await hubDeB.EsperarAsync("ConversationMessage")).GetProperty("message").GetProperty("replyTo");
        paraB.GetProperty("id").GetGuid().ShouldBe(antiga);
        paraB.GetProperty("text").GetString().ShouldBe("segredo antigo");
        (await hubDeC.EsperarAsync("ConversationMessage")).GetProperty("message").GetProperty("replyTo").ValueKind.ShouldBe(JsonValueKind.Null);
        (await UltimaAsync(c, grupo)).GetProperty("replyTo").ValueKind.ShouldBe(JsonValueKind.Null);

        // Nem as reações e edições da mensagem antiga chegam nele, e ele não mexe nela.
        await PutAsync(a, $"{Mensagens(grupo)}/{antiga}/reaction", new { emoji = "👍" });
        await hubDeB.EsperarAsync("ConversationMessageChanged");
        await hubDeC.NaoRecebeAsync("ConversationMessageChanged");
        (await PutAsync(c, $"{Mensagens(grupo)}/{antiga}/reaction", new { emoji = "👍" })).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await EnviarAsync(HttpMethod.Post, c, Mensagens(grupo), new { text = "o que era?", replyToId = antiga }))
            .StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.GetAsync(c, $"{Mensagens(grupo)}?until={antiga}")).StatusCode.ShouldBe(HttpStatusCode.NotFound);

        // Apagada, o trecho some de quem já o via.
        await _factory.DeleteAsync(b, $"{Mensagens(grupo)}/{antiga}");
        var citada = (await UltimaAsync(b, grupo)).GetProperty("replyTo");
        citada.GetProperty("isDeleted").GetBoolean().ShouldBeTrue();
        citada.GetProperty("text").GetString().ShouldBeEmpty();
    }

    [Fact]
    public async Task Fixar_QualquerUmDaConversa_EApagarTiraDasFixadas()
    {
        var (a, b, c, grupo) = await GrupoAsync();
        var primeira = await EscreverAsync(a, grupo, "endereço");
        var segunda = await EscreverAsync(a, grupo, "horário");
        foreach (var id in new[] { primeira, segunda })
        {
            (await PutAsync(b, $"{Mensagens(grupo)}/{id}/pin", new { pinned = true })).StatusCode.ShouldBe(HttpStatusCode.OK);
        }

        async Task<List<Guid>> FixadasAsync(UsuarioLogado quem) =>
            [.. (await LerAsync(await _factory.GetAsync(quem, $"{Mensagens(grupo)}/pinned"))).EnumerateArray().Select(m => m.GetProperty("id").GetGuid())];

        (await FixadasAsync(a)).ShouldBe([segunda, primeira]);
        (await _factory.GetAsync(c, $"{Mensagens(grupo)}/pinned")).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        await EnviarAsync(HttpMethod.Post, a, $"{Raiz}/{grupo}/members", new { userIds = new[] { c.Id } });
        (await FixadasAsync(c)).ShouldBeEmpty("são de antes de ele entrar");

        await PutAsync(a, $"{Mensagens(grupo)}/{primeira}/pin", new { pinned = false });
        await _factory.DeleteAsync(a, $"{Mensagens(grupo)}/{segunda}");
        (await FixadasAsync(a)).ShouldBeEmpty();
    }

    [Fact]
    public async Task Buscar_SemAcentoNemMaiuscula_ESoDesdeAEntrada()
    {
        var (a, b, c, grupo) = await GrupoAsync();
        await EscreverAsync(a, grupo, "SESSÃO na sexta");
        var apagada = await EscreverAsync(a, grupo, "sessão cancelada");
        await _factory.DeleteAsync(a, $"{Mensagens(grupo)}/{apagada}");
        await EnviarAsync(HttpMethod.Post, a, $"{Raiz}/{grupo}/members", new { userIds = new[] { c.Id } });
        await EscreverAsync(a, grupo, "100% (de verdade)");

        async Task<List<string?>> BuscarAsync(UsuarioLogado quem, string texto) =>
            [.. (await ItensAsync(quem, $"{Mensagens(grupo)}/search?search={Uri.EscapeDataString(texto)}")).Select(m => m.GetProperty("text").GetString())];

        (await BuscarAsync(b, "sessao")).ShouldBe(["SESSÃO na sexta"]);
        (await BuscarAsync(b, "0% (DE")).ShouldBe(["100% (de verdade)"]);
        (await BuscarAsync(b, ".*")).ShouldBeEmpty();
        (await BuscarAsync(c, "sessao")).ShouldBeEmpty();
        (await _factory.GetAsync(b, $"{Mensagens(grupo)}/search?search=a")).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Listar_AteUmaMensagem_VaiAlemDoLimiteEContinuaPeloCursor()
    {
        var (a, b, _, grupo) = await GrupoAsync();
        var ids = new List<Guid>();
        for (var i = 0; i < 12; i++)
        {
            ids.Add(await EscreverAsync(i % 2 == 0 ? a : b, grupo, $"{i}"));
        }

        var primeira = await LerAsync(await _factory.GetAsync(a, $"{Mensagens(grupo)}?limit=3"));
        var cursor = Uri.EscapeDataString(primeira.GetProperty("nextCursor").GetString()!);
        var ate = await ItensAsync(a, $"{Mensagens(grupo)}?limit=3&cursor={cursor}&until={ids[0]}");

        ate.Select(m => m.GetProperty("id").GetGuid()).Take(9).ShouldBe(ids.Take(9).Reverse());
    }

    [Fact]
    public async Task Silenciar_EFotoDoGrupo()
    {
        var (a, b, _, grupo) = await GrupoAsync();
        (await LerAsync(await PutAsync(b, $"{Raiz}/{grupo}/mute", new { muted = true }))).GetProperty("isMuted").GetBoolean().ShouldBeTrue();
        (await LerAsync(await _factory.GetAsync(a, $"{Raiz}/{grupo}"))).GetProperty("isMuted").GetBoolean().ShouldBeFalse();

        async Task<string> SubirAsync(UsuarioLogado quem) =>
            (await LerAsync(await EnviarAsync(HttpMethod.Post, quem, "/api/uploads/sign", new { type = "group", contentType = "image/webp" })))
            .GetProperty("path").GetString()!;

        var foto = await SubirAsync(a);
        (await PutAsync(b, $"{Raiz}/{grupo}/image", new { path = await SubirAsync(b) })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await PutAsync(a, $"{Raiz}/{grupo}/image", new { path = await SubirAsync(b) })).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await LerAsync(await PutAsync(a, $"{Raiz}/{grupo}/image", new { path = foto }))).GetProperty("imageUrl").GetString()
            .ShouldBe(_factory.Storage.ObterUrlPublica(foto));
        (await UltimaAsync(b, grupo)).GetProperty("type").GetString().ShouldBe("group_photo_changed");

        var outra = await SubirAsync(a);
        await PutAsync(a, $"{Raiz}/{grupo}/image", new { path = outra });
        _factory.Storage.Apagados.ShouldBe([foto]);
        await _factory.DeleteAsync(a, $"{Raiz}/{grupo}");
        _factory.Storage.Apagados.ShouldBe([foto, outra]);
    }

    [Fact]
    public async Task Apelido_SoQuemDeuVe_ESomeComAAmizade()
    {
        var (a, b) = await _factory.CriarDoisUsuariosLogadosAsync();
        var url = $"/api/friends/{b.Id}/alias";
        (await PutAsync(a, url, new { alias = "Bardo" })).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        await _factory.TornarAmigosAsync(a, b);
        (await PutAsync(a, url, new { alias = "  O   Bardo " })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await PutAsync(a, url, new { alias = new string('x', 41) })).StatusCode.ShouldBe(HttpStatusCode.BadRequest);

        async Task<string?> ApelidoAsync(UsuarioLogado quem) =>
            (await LerAsync(await _factory.GetAsync(quem, "/api/friends"))).EnumerateArray().ShouldHaveSingleItem().GetProperty("alias").GetString();

        (await ApelidoAsync(a)).ShouldBe("O Bardo");
        (await ApelidoAsync(b)).ShouldBeNull();
        (await LerAsync(await _factory.GetAsync(a, $"/api/users/{b.Dados.Nick}"))).GetProperty("friendship").GetProperty("alias").GetString().ShouldBe("O Bardo");
        (await LerAsync(await _factory.GetAsync(b, $"/api/users/{a.Dados.Nick}"))).GetProperty("friendship").GetProperty("alias").GetString().ShouldBeNull();

        await _factory.DeleteAsync(a, ClienteDaTaberna.Amigo(b.Id));
        await _factory.TornarAmigosAsync(a, b);
        (await ApelidoAsync(a)).ShouldBeNull();
    }

    [Fact]
    public async Task Cartoes_SoComTodosNaMesmaCampanha_ESemDarAcesso()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(3);
        var (dono, outro, deFora) = (amigos[0], amigos[1], amigos[2]);
        var campanha = await _factory.CriarCampanhaAsync(mestre, "A Mina Perdida");
        foreach (var jogador in new[] { dono, outro })
        {
            var convite = (await _factory.ConvidarComSucessoAsync(mestre, campanha.Id, jogador)).ShouldHaveSingleItem();
            (await _factory.AceitarAsync(jogador, convite.Id)).IsSuccessStatusCode.ShouldBeTrue();
        }

        var documento = (await LerAsync(await EnviarAsync(HttpMethod.Post, dono, $"/api/campaigns/{campanha.Id}/documents", new { title = "Diário" }))).GetProperty("id").GetGuid();
        var ficha = (await LerAsync(await EnviarAsync(HttpMethod.Post, dono, $"/api/campaigns/{campanha.Id}/characters", new { name = "Guarda" }))).GetProperty("id").GetGuid();
        var chat = (await LerAsync(await _factory.GetAsync(dono, $"{Raiz}/campaigns/{campanha.Id}"))).GetProperty("id").GetGuid();

        // No chat da campanha o dono manda os dele; o outro jogador, não.
        var paraMandar = (await LerAsync(await _factory.GetAsync(dono, $"{Raiz}/{chat}/cards"))).GetProperty("campaigns").EnumerateArray().ShouldHaveSingleItem();
        paraMandar.GetProperty("sheets").EnumerateArray().ShouldHaveSingleItem().GetProperty("name").GetString().ShouldBe("Guarda");
        paraMandar.GetProperty("documents").EnumerateArray().ShouldHaveSingleItem().GetProperty("name").GetString().ShouldBe("Diário");
        (await LerAsync(await _factory.GetAsync(outro, $"{Raiz}/{chat}/cards"))).GetProperty("campaigns").GetArrayLength().ShouldBe(0);
        (await MandarAsync(outro, chat, "document", documento)).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await MandarAsync(dono, chat, "document", documento)).StatusCode.ShouldBe(HttpStatusCode.Created);

        async Task<bool> PodeAbrirAsync(UsuarioLogado quem) => (await UltimaAsync(quem, chat)).GetProperty("card").GetProperty("canOpen").GetBoolean();
        (await PodeAbrirAsync(dono)).ShouldBeTrue();
        (await PodeAbrirAsync(mestre)).ShouldBeTrue();
        (await PodeAbrirAsync(outro)).ShouldBeFalse();
        (await _factory.GetAsync(outro, $"/api/documents/{documento}")).StatusCode.ShouldBe(HttpStatusCode.NotFound, "mandar não dá acesso");
        await PutAsync(
            dono,
            $"/api/documents/{documento}",
            new { title = "Outro nome", content = new { type = "doc", content = Array.Empty<object>() }, visibility = "public", folderId = (Guid?)null, viewerIds = Array.Empty<Guid>() });
        (await PodeAbrirAsync(outro)).ShouldBeTrue();
        (await UltimaAsync(outro, chat)).GetProperty("card").GetProperty("name").GetString().ShouldBe("Diário");

        (await MandarAsync(mestre, chat, "sheet", ficha)).StatusCode.ShouldBe(HttpStatusCode.Created, "o mestre manda qualquer ficha dele");
        (await PodeAbrirAsync(outro)).ShouldBeFalse();

        // Com alguém de fora da campanha, nem o dono manda.
        var grupo = (await LerAsync(await EnviarAsync(
            HttpMethod.Post, mestre, $"{Raiz}/groups", new { name = "Misturado", userIds = new[] { dono.Id, deFora.Id } }))).GetProperty("id").GetGuid();
        (await MandarAsync(dono, grupo, "sheet", ficha)).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Rolagem_SoAPropria_EFicaDepoisQueAOriginalSome()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(1);
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var convite = (await _factory.ConvidarComSucessoAsync(mestre, campanha.Id, amigos[0])).ShouldHaveSingleItem();
        await _factory.AceitarAsync(amigos[0], convite.Id);
        var rolagem = await LerAsync(await EnviarAsync(
            HttpMethod.Post, mestre, $"/api/campaigns/{campanha.Id}/rolls", new { source = "tray", formula = "2d6+1", description = "Dano" }));
        var id = rolagem.GetProperty("id").GetGuid();
        var direta = (await LerAsync(await EnviarAsync(HttpMethod.Post, mestre, $"{Raiz}/direct", new { userId = amigos[0].Id }))).GetProperty("id").GetGuid();

        (await MandarAsync(amigos[0], direta, "roll", id)).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await LerAsync(await _factory.GetAsync(mestre, $"{Raiz}/{direta}/cards"))).GetProperty("rolls").GetArrayLength().ShouldBe(1);
        await PreferirAsync("vinho", "star-blue");
        (await MandarAsync(mestre, direta, "roll", id)).StatusCode.ShouldBe(HttpStatusCode.Created);
        await PreferirAsync("#112233", "green");
        await using (var db = postgres.CriarDbContext())
        {
            await db.Rolagens.Where(r => r.Id == id).ExecuteDeleteAsync();
        }

        var cartao = (await UltimaAsync(amigos[0], direta)).GetProperty("card");
        cartao.GetProperty("name").GetString().ShouldBe("Dano");
        cartao.GetProperty("roll").GetProperty("total").GetInt32().ShouldBe(rolagem.GetProperty("total").GetInt32());
        cartao.GetProperty("roll").GetProperty("results").GetArrayLength().ShouldBeGreaterThan(0);
        // O dado e a bandeja são os da hora do envio.
        (await DadoEBandejaAsync()).ShouldBe(("vinho", "star-blue"));

        // A mensagem de antes de guardar os dois usa os de hoje.
        await using (var db = postgres.CriarDbContext())
        {
            await db.Database.ExecuteSqlAsync(
                $"UPDATE conversation_messages SET card_roll = card_roll - 'diceColor' - 'trayColor' WHERE conversation_id = {direta}");
        }

        (await DadoEBandejaAsync()).ShouldBe(("#112233", "green"));

        async Task PreferirAsync(string diceColor, string trayColor) =>
            (await EnviarAsync(HttpMethod.Put, mestre, "/api/me/preferences", new { diceColor, trayColor })).EnsureSuccessStatusCode();

        async Task<(string?, string?)> DadoEBandejaAsync()
        {
            var roll = (await UltimaAsync(amigos[0], direta)).GetProperty("card").GetProperty("roll");
            return (roll.GetProperty("diceColor").GetString(), roll.GetProperty("trayColor").GetString());
        }
    }

    [Fact]
    public async Task Votacao_CadaUmMarcaQuandoPode_ESoOMestreOuQuemAbriuEncerra()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(2);
        var (dono, outro) = (amigos[0], amigos[1]);
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        foreach (var jogador in new[] { dono, outro })
        {
            var convite = (await _factory.ConvidarComSucessoAsync(mestre, campanha.Id, jogador)).ShouldHaveSingleItem();
            await _factory.AceitarAsync(jogador, convite.Id);
        }

        var chat = (await LerAsync(await _factory.GetAsync(dono, $"{Raiz}/campaigns/{campanha.Id}"))).GetProperty("id").GetGuid();
        var sabado = DateTimeOffset.UtcNow.AddDays(3);
        string[] dates = [sabado.AddDays(1).ToString("O"), sabado.ToString("O")];
        Task<HttpResponseMessage> AbrirAsync(Guid conversa, params string[] datas) =>
            EnviarAsync(HttpMethod.Post, dono, Mensagens(conversa), new { poll = new { dates = datas } });

        (await AbrirAsync(chat, dates[0])).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await AbrirAsync(chat, dates[0], DateTimeOffset.UtcNow.AddHours(-1).ToString("O"))).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        var aberta = await LerAsync(await AbrirAsync(chat, dates));
        var opcoes = aberta.GetProperty("poll").GetProperty("options").EnumerateArray().Select(o => o.GetProperty("startsAt").GetDateTimeOffset()).ToList();
        opcoes.ShouldBeInOrder();
        var url = $"{Mensagens(chat)}/{aberta.GetProperty("id").GetGuid()}";

        await using var hub = await ConexaoNoHub.AbrirAsync(_factory, dono.AccessToken);
        await LerAsync(await PutAsync(outro, $"{url}/vote", new { option = 0, answer = "yes" }));
        await hub.EsperarAsync("ConversationMessageChanged");
        await LerAsync(await PutAsync(outro, $"{url}/vote", new { option = 0, answer = "maybe" }));
        await LerAsync(await PutAsync(outro, $"{url}/vote", new { option = 1, answer = "no" }));
        await LerAsync(await PutAsync(outro, $"{url}/vote", new { option = 1, answer = (string?)null }));
        (await PutAsync(outro, $"{url}/vote", new { option = 0, answer = "nunca" })).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await PutAsync(outro, $"{url}/vote", new { option = 2, answer = "yes" })).StatusCode.ShouldBe(HttpStatusCode.NotFound);

        var votos = (await UltimaAsync(mestre, chat)).GetProperty("poll").GetProperty("options").EnumerateArray()
            .Select(o => o.GetProperty("votes").EnumerateArray().Select(v => v.GetProperty("answer").GetString()).ToList()).ToList();
        votos[0].ShouldBe(["maybe"]);
        votos[1].ShouldBeEmpty();

        (await PutAsync(outro, $"{url}/poll", new { closed = true })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        await LerAsync(await PutAsync(mestre, $"{url}/poll", new { closed = true }));
        (await PutAsync(outro, $"{url}/vote", new { option = 0, answer = "yes" })).StatusCode.ShouldBe(HttpStatusCode.Conflict);
        await LerAsync(await PutAsync(dono, $"{url}/poll", new { closed = false }));
        await LerAsync(await PutAsync(outro, $"{url}/vote", new { option = 0, answer = "yes" }));

        await _factory.DeleteAsync(dono, url);
        (await UltimaAsync(mestre, chat)).GetProperty("poll").ValueKind.ShouldBe(JsonValueKind.Null);
    }

    [Fact]
    public async Task Votacao_SoNoChatDaCampanha()
    {
        var (a, _, _, grupo) = await GrupoAsync();
        string[] dates = [DateTimeOffset.UtcNow.AddDays(1).ToString("O"), DateTimeOffset.UtcNow.AddDays(2).ToString("O")];

        (await EnviarAsync(HttpMethod.Post, a, Mensagens(grupo), new { poll = new { dates } })).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }
}
