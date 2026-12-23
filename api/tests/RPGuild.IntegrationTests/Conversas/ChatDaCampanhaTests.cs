using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using RPGuild.Application.Campanhas;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Campanhas.Convites;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Conversas;

[Collection(IntegrationCollection.Name)]
public sealed class ChatDaCampanhaTests(PostgresFixture postgres) : IDisposable
{
    private const string Raiz = "/api/conversations";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private static string Chat(Guid campanhaId) => $"{Raiz}/campaigns/{campanhaId}";

    private static string Mensagens(Guid id) => $"{Raiz}/{id}/messages";

    private static async Task<JsonElement> LerAsync(HttpResponseMessage resposta, HttpStatusCode esperado = HttpStatusCode.OK)
    {
        resposta.StatusCode.ShouldBe(esperado);
        return await resposta.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<Guid> ChatDeAsync(UsuarioLogado quem, Guid campanhaId) =>
        (await LerAsync(await _factory.GetAsync(quem, Chat(campanhaId)))).GetProperty("id").GetGuid();

    private async Task<HttpResponseMessage> EscreverAsync(UsuarioLogado quem, Guid conversa, string texto)
    {
        using var cliente = _factory.CriarClienteAutenticado(quem.AccessToken);
        return await cliente.PostAsJsonAsync(Mensagens(conversa), new { texto });
    }

    private async Task<List<JsonElement>> ConversasDeAsync(UsuarioLogado quem) =>
        [.. (await LerAsync(await _factory.GetAsync(quem, Raiz))).EnumerateArray()];

    private async Task<List<string?>> TextosDeAsync(UsuarioLogado quem, Guid conversa) =>
        [.. (await LerAsync(await _factory.GetAsync(quem, Mensagens(conversa)))).GetProperty("items").EnumerateArray()
            .Select(m => m.GetProperty("text").GetString())];

    private async Task EntrarAsync(UsuarioLogado mestre, Guid campanhaId, UsuarioLogado jogador)
    {
        var convite = (await _factory.ConvidarComSucessoAsync(mestre, campanhaId, jogador)).ShouldHaveSingleItem();
        (await _factory.AceitarAsync(jogador, convite.Id)).IsSuccessStatusCode.ShouldBeTrue();
    }

    private async Task LigarAsync(UsuarioLogado mestre, Guid campanhaId, bool ligado)
    {
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);
        (await cliente.PutAsJsonAsync($"/api/campaigns/{campanhaId}/rule-options", new
        {
            permitirAtributosRolados = false,
            permitirPvRolado = false,
            regrasOpcionais = ligado ? Array.Empty<string>() : ["chatOff"],
        })).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task CampanhaNova_TemChat_SoParaAMesa_ESoVaiParaAListaComMensagem()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(2);
        var campanha = await _factory.CriarCampanhaAsync(mestre, "A Mina Perdida");
        await EntrarAsync(mestre, campanha.Id, amigos[0]);
        var id = await ChatDeAsync(mestre, campanha.Id);

        (await ConversasDeAsync(amigos[0])).ShouldBeEmpty();
        await using var hub = await ConexaoNoHub.AbrirAsync(_factory, amigos[0].AccessToken);
        (await EscreverAsync(mestre, id, "sexta às 20h")).StatusCode.ShouldBe(HttpStatusCode.Created);

        (await hub.EsperarAsync("ConversationMessage")).GetProperty("conversationId").GetGuid().ShouldBe(id);
        var naLista = (await ConversasDeAsync(amigos[0])).ShouldHaveSingleItem();
        naLista.GetProperty("type").GetString().ShouldBe("campaign");
        naLista.GetProperty("name").GetString().ShouldBe("A Mina Perdida");
        naLista.GetProperty("campaignId").GetGuid().ShouldBe(campanha.Id);
        naLista.GetProperty("unread").GetInt32().ShouldBe(1);
        naLista.GetProperty("canSend").GetBoolean().ShouldBeTrue();
        naLista.GetProperty("members").GetArrayLength().ShouldBe(2);

        // O amigo do mestre que não joga nela não vê nada.
        (await _factory.GetAsync(amigos[1], Chat(campanha.Id))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.GetAsync(amigos[1], Mensagens(id))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await EscreverAsync(amigos[1], id, "oi")).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task QuemEntraDepois_LeTudo_SemContarComoNaoLido()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(1);
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var id = await ChatDeAsync(mestre, campanha.Id);
        await EscreverAsync(mestre, id, "antes");

        await EntrarAsync(mestre, campanha.Id, amigos[0]);

        (await TextosDeAsync(amigos[0], id)).ShouldBe(["antes"]);
        var naLista = (await ConversasDeAsync(amigos[0])).ShouldHaveSingleItem();
        naLista.GetProperty("unread").GetInt32().ShouldBe(0);
        naLista.GetProperty("isNew").GetBoolean().ShouldBeFalse();
    }

    [Fact]
    public async Task Removido_PerdeOChat_EAsMensagensDeleFicam()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(1);
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await EntrarAsync(mestre, campanha.Id, amigos[0]);
        var id = await ChatDeAsync(mestre, campanha.Id);
        await EscreverAsync(amigos[0], id, "tchau");
        await using var hub = await ConexaoNoHub.AbrirAsync(_factory, amigos[0].AccessToken);

        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);
        (await cliente.PostAsJsonAsync(
            $"/api/campaigns/{campanha.Id}/members/{amigos[0].Id}/removal", new { fichas = Array.Empty<object>(), docs = "delete" }))
            .StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await hub.EsperarAsync("ConversationChanged")).GetProperty("action").GetString().ShouldBe("deleted");
        (await ConversasDeAsync(amigos[0])).ShouldBeEmpty();
        (await _factory.GetAsync(amigos[0], Mensagens(id))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await TextosDeAsync(mestre, id)).ShouldBe(["tchau"]);
    }

    [Fact]
    public async Task Desligado_SomeENinguemEscreve_ELigadoDeNovoVoltaComAsMensagens()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(1);
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await EntrarAsync(mestre, campanha.Id, amigos[0]);
        var id = await ChatDeAsync(mestre, campanha.Id);
        await EscreverAsync(mestre, id, "guardada");
        await using var hub = await ConexaoNoHub.AbrirAsync(_factory, amigos[0].AccessToken);

        await LigarAsync(mestre, campanha.Id, ligado: false);

        (await hub.EsperarAsync("ConversationChanged")).GetProperty("action").GetString().ShouldBe("updated");
        (await ConversasDeAsync(amigos[0])).ShouldBeEmpty();
        (await _factory.GetAsync(mestre, Chat(campanha.Id))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await EscreverAsync(amigos[0], id, "oi?")).StatusCode.ShouldBe(HttpStatusCode.Forbidden);

        await LigarAsync(mestre, campanha.Id, ligado: true);
        (await TextosDeAsync(amigos[0], id)).ShouldBe(["guardada"]);
        (await EscreverAsync(amigos[0], id, "voltou")).StatusCode.ShouldBe(HttpStatusCode.Created);
    }

    [Fact]
    public async Task NinguemAdministraOChatComoGrupo()
    {
        var (mestre, _) = await _factory.CriarMestreComAmigosAsync(1);
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var id = await ChatDeAsync(mestre, campanha.Id);

        (await _factory.DeleteAsync(mestre, $"{Raiz}/{id}")).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.DeleteAsync(mestre, $"{Raiz}/{id}/members/{mestre.Id}")).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);
        (await cliente.PutAsJsonAsync($"{Raiz}/{id}", new { nome = "Outro" })).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ExcluirACampanha_ApagaOChatComAsFotos()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(1);
        var campanha = await _factory.CriarCampanhaAsync(mestre, "Curta");
        await EntrarAsync(mestre, campanha.Id, amigos[0]);
        var id = await ChatDeAsync(mestre, campanha.Id);
        await EscreverAsync(mestre, id, "fim");
        var foto = $"messages/{mestre.Id}/{Guid.NewGuid()}.webp";
        using (var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken))
        {
            (await cliente.PostAsJsonAsync(Mensagens(id), new { image = new { path = foto, width = 800, height = 600 } }))
                .StatusCode.ShouldBe(HttpStatusCode.Created);
        }

        await using var hub = await ConexaoNoHub.AbrirAsync(_factory, amigos[0].AccessToken);

        (await _factory.ExcluirAsync(mestre, campanha.Id, "Curta", ConfirmacaoDeExclusao.Frase)).IsSuccessStatusCode.ShouldBeTrue();

        (await hub.EsperarAsync("ConversationChanged")).GetProperty("action").GetString().ShouldBe("deleted");
        await using var db = postgres.CriarDbContext();
        (await db.Conversas.AnyAsync(c => c.Id == id)).ShouldBeFalse();
        (await db.MensagensDasConversas.AnyAsync(m => m.ConversaId == id)).ShouldBeFalse();
        _factory.Storage.Apagados.ShouldContain(foto);
    }

    [Fact]
    public async Task Migration_DaChatParaAsCampanhasQueJaExistem()
    {
        await using var db = postgres.CriarDbContext(await postgres.CriarBancoVazioAsync());
        await db.GetService<IMigrator>().MigrateAsync("LinksDeConvite");
        await db.Database.ExecuteSqlRawAsync(
            """
            INSERT INTO users (id, nome, nick, nick_normalizado, email, normalized_email, user_name, normalized_user_name, email_confirmed,
                phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count, created_at)
            SELECT gen_random_uuid(), n, n, n, n, n, n, n, true, false, false, false, 0, now() FROM unnest(ARRAY['mestre', 'jogador', 'fora']) n;
            INSERT INTO campaigns (id, owner_id, system_id, nome, created_at, updated_at)
            SELECT gen_random_uuid(), id, (SELECT min(id) FROM game_systems), 'Antiga', now(), now() FROM users WHERE nick = 'mestre';
            INSERT INTO campaign_members (campaign_id, user_id, joined_at)
            SELECT c.id, u.id, now() FROM campaigns c, users u WHERE u.nick = 'jogador';
            """);

        await db.Database.MigrateAsync();

        var chat = await db.Conversas.SingleAsync();
        chat.CampanhaId.ShouldBe((await db.Campanhas.SingleAsync()).Id);
        var participantes = await db.ParticipantesDasConversas.Select(p => p.UserId).ToListAsync();
        var daMesa = await db.Users.Where(u => u.Nick != "fora").Select(u => u.Id).ToListAsync();
        participantes.ShouldBe(daMesa, ignoreOrder: true);
    }
}
