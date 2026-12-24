using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Rolagens;

[Collection(IntegrationCollection.Name)]
public sealed class EstatisticasDeRolagemTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Escondida_SoContaDepoisDeRevelada_EUmaVezSo()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var jogador = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        using var cliente = _factory.CriarClienteAutenticado(jogador.AccessToken);
        (await cliente.GetFromJsonAsync<JsonElement>(Url(jogador))).GetArrayLength().ShouldBe(0);

        // Act: 50d20kh1 dá 20 natural em 92% das vezes; o esperado sai do que a API sorteou.
        var rolada = await cliente.PostAsJsonAsync(
            $"/api/campaigns/{campanha.Id}/rolls", new { source = "tray", formula = "50d20kh1", visibility = "hidden" });
        rolada.StatusCode.ShouldBe(HttpStatusCode.Created, await rolada.Content.ReadAsStringAsync());
        var rolagem = await rolada.Content.ReadFromJsonAsync<JsonElement>();

        // Assert
        (await cliente.GetFromJsonAsync<JsonElement>(Url(jogador))).GetArrayLength().ShouldBe(0);

        var revelar = $"/api/campaigns/{campanha.Id}/rolls/{rolagem.GetProperty("id").GetGuid()}/reveal";
        (await cliente.PostAsync(revelar, null)).IsSuccessStatusCode.ShouldBeTrue();
        (await cliente.PostAsync(revelar, null)).StatusCode.ShouldBe(HttpStatusCode.Conflict);

        using var doMestre = _factory.CriarClienteAutenticado(mestre.AccessToken);
        var linha = (await doMestre.GetFromJsonAsync<JsonElement>(Url(jogador))).EnumerateArray().ShouldHaveSingleItem();
        linha.GetProperty("system").GetProperty("slug").GetString().ShouldBe("dnd2024");
        linha.GetProperty("total").GetInt32().ShouldBe(1);
        linha.GetProperty("criticals").GetInt32().ShouldBe(rolagem.GetProperty("total").GetInt32() == 20 ? 1 : 0);
        linha.GetProperty("fumbles").GetInt32().ShouldBe(0);
    }

    [Fact]
    public async Task Publicas_NaMesmaHora_SomamTodas()
    {
        // Arrange: a espera da bandeja é por campanha, então cada rolagem sai numa.
        var (mestre, campanhas) = await _factory.CriarUsuarioComCampanhasAsync(4);
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);

        // Act
        var respostas = await Task.WhenAll(campanhas.Select(id =>
            cliente.PostAsJsonAsync($"/api/campaigns/{id}/rolls", new { source = "tray", formula = "1d6" })));

        // Assert
        respostas.ShouldAllBe(r => r.StatusCode == HttpStatusCode.Created);
        var linha = (await cliente.GetFromJsonAsync<JsonElement>(Url(mestre))).EnumerateArray().ShouldHaveSingleItem();
        linha.GetProperty("total").GetInt32().ShouldBe(4);
        linha.GetProperty("criticals").GetInt32().ShouldBe(0);
        linha.GetProperty("fumbles").GetInt32().ShouldBe(0);
    }

    [Fact]
    public async Task NickQueNaoExiste_Retorna404()
    {
        var usuario = await _factory.CriarUsuarioELogarAsync();
        using var cliente = _factory.CriarClienteAutenticado(usuario.AccessToken);

        (await cliente.GetAsync("/api/users/ninguem_com_este/roll-stats")).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Migration_ComecaPelasRolagensQueAindaExistem()
    {
        // Arrange: o banco como estava antes da contagem, com rolagens dos três sistemas.
        await using var db = postgres.CriarDbContext(await postgres.CriarBancoVazioAsync());
        var migrador = db.GetService<IMigrator>();
        await migrador.MigrateAsync("PerfilNovo");
        await db.Database.ExecuteSqlRawAsync(
            """
            SET session_replication_role = replica;
            INSERT INTO campaigns (id, owner_id, system_id, nome, created_at, updated_at)
            SELECT ('00000000-0000-0000-0000-00000000000' || s)::uuid, gen_random_uuid(), s, 'c', now(), now()
            FROM unnest(ARRAY[1, 4, 6]) s;
            INSERT INTO users (id, nome, nick, nick_normalizado, created_at, email_confirmed, phone_number_confirmed, two_factor_enabled,
                lockout_enabled, access_failed_count)
            VALUES ('00000000-0000-0000-0000-0000000000aa', 'Ana', 'ana', 'ANA', now(), true, false, false, false, 0);
            INSERT INTO dice_rolls (id, campaign_id, user_id, origem, formula, formula_final, modo, visibilidade, revelada_em, teste, resultados, total, created_at)
            SELECT gen_random_uuid(), ('00000000-0000-0000-0000-00000000000' || v.s)::uuid, '00000000-0000-0000-0000-0000000000aa',
                'tray', 'x', 'x', 'normal', v.vis, CASE WHEN v.revelada THEN now() END, v.teste::jsonb, v.res::jsonb, 1, now()
            FROM (VALUES
                (1, 'public', false, NULL, '[{{"sides":20,"dice":[{{"value":20,"dropped":false}}]}}]'),
                (1, 'public', false, NULL, '[{{"sides":20,"dice":[{{"value":20,"dropped":true}},{{"value":1,"dropped":false}}]}}]'),
                (1, 'public', false, NULL, '[{{"sides":20,"dice":[{{"value":20,"dropped":false}},{{"value":1,"dropped":false}}]}}]'),
                (1, 'public', false, NULL, '[{{"constant":3}}]'),
                (1, 'hidden', false, NULL, '[{{"sides":20,"dice":[{{"value":20,"dropped":false}}]}}]'),
                (1, 'gm_blind', true, NULL, '[{{"sides":20,"dice":[{{"value":20,"dropped":false}}]}}]'),
                (4, 'public', false, '{{"level":"critical"}}', '[]'),
                (4, 'public', false, '{{"level":"fumble"}}', '[]'),
                (4, 'public', false, NULL, '[]'),
                (6, 'public', false, '{{"critical":true,"fumble":false}}', '[]'),
                (6, 'public', false, '{{"critical":false,"fumble":true}}', '[]')
            ) v(s, vis, revelada, teste, res);
            """);

        // Act
        await migrador.MigrateAsync();

        // Assert
        var linhas = await db.EstatisticasDeRolagens.AsNoTracking().OrderBy(e => e.SystemId).ToListAsync();
        linhas.Select(e => (e.SystemId, e.Total, e.Criticos, e.FalhasCriticas)).ShouldBe([(1, 5, 3, 1), (4, 3, 1, 1), (6, 2, 1, 1)]);
    }

    private static string Url(UsuarioLogado de) => $"/api/users/{de.Dados.Nick}/roll-stats";
}
