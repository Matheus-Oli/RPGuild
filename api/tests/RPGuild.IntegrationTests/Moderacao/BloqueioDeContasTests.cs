using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using RPGuild.Application.Campanhas;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Infra;
using static RPGuild.IntegrationTests.Moderacao.AdministracaoDeTeste;

namespace RPGuild.IntegrationTests.Moderacao;

[Collection(IntegrationCollection.Name)]
public sealed class BloqueioDeContasTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Contas_SoAdmin_AchaPorNomeNickOuEmail()
    {
        var admin = await _factory.CriarAdminAsync();
        var pessoa = await _factory.CriarUsuarioELogarAsync();
        (await _factory.GetAsync(pessoa, $"{Admin}/accounts")).DeveSerProblema(HttpStatusCode.Forbidden);
        (await _factory.GetAsync(pessoa, $"{Admin}/overview")).DeveSerProblema(HttpStatusCode.Forbidden);
        (await BloquearAsync(pessoa, admin, 1)).DeveSerProblema(HttpStatusCode.Forbidden);
        (await DesfazerAsync(pessoa, admin)).DeveSerProblema(HttpStatusCode.Forbidden);

        foreach (var busca in new[] { pessoa.Dados.Nick, $"@{pessoa.Dados.Nick}", pessoa.Dados.Email.ToUpperInvariant() })
        {
            var conta = (await ContasAsync(admin, $"search={Uri.EscapeDataString(busca)}")).Single();
            conta.GetProperty("id").GetGuid().ShouldBe(pessoa.Id);
            conta.GetProperty("block").ValueKind.ShouldBe(JsonValueKind.Null);
            conta.GetProperty("lastSeenAt").ValueKind.ShouldBe(JsonValueKind.String);
        }

        (await ContasAsync(admin, "search=%25%25%25")).ShouldBeEmpty();
    }

    [Fact]
    public async Task Suspender_TiraDoSiteNaHora_ExplicaNaEntrada_EAcabaSozinho()
    {
        var admin = await _factory.CriarAdminAsync();
        var pessoa = await _factory.CriarUsuarioELogarAsync();
        await using var hub = await ConexaoNoHub.AbrirAsync(_factory, pessoa.AccessToken);

        (await BloquearAsync(admin, pessoa, 0)).DeveSerProblema(HttpStatusCode.BadRequest);
        (await BloquearAsync(admin, pessoa, 7, " ")).DeveSerProblema(HttpStatusCode.BadRequest);
        (await BloquearAsync(admin, admin, 7)).DeveSerProblema(HttpStatusCode.Conflict);
        (await BloquearAsync(admin, pessoa, 7, "Ofendeu a mesa.")).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await hub.EsperarAsync("AccountBlocked")).GetProperty("message").GetString()!.ShouldContain("Ofendeu a mesa.");
        await hub.EsperarFecharAsync();
        (await _factory.GetAsync(pessoa, "/api/me")).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        await Should.ThrowAsync<Exception>(async () => await ConexaoNoHub.AbrirAsync(_factory, pessoa.AccessToken));

        var entrada = await EntrarAsync(pessoa);
        entrada.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        var problema = await entrada.JsonAsync();
        problema.GetProperty("code").GetString().ShouldBe("account_blocked");
        problema.GetProperty("detail").GetString()!.ShouldContain("Ofendeu a mesa.");
        // Com a senha errada, ninguém fica sabendo do bloqueio.
        (await EntrarAsync(pessoa, "Senha-errada-1")).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);

        using var cliente = _factory.CriarCliente();
        (await cliente.SendAsync(RefreshCookie.Post("/api/auth/refresh", pessoa.RefreshCookie))).StatusCode.ShouldBe(HttpStatusCode.Forbidden);

        _factory.Fila.Enfileiradas.Last(m => m.Para == pessoa.Dados.Email).Texto.ShouldContain("Ofendeu a mesa.");
        (await ContasAsync(admin, "blocked=true")).ShouldContain(c => c.GetProperty("id").GetGuid() == pessoa.Id);
        (await _factory.LerAsync(admin, $"{Admin}/history")).GetProperty("items")[0].GetProperty("type").GetString().ShouldBe("account_suspended");

        // O prazo acabou: a mesma sessão volta a valer, sem ninguém desfazer.
        await _factory.ExecutarNoBancoAsync(
            "UPDATE users SET blocked_until = now() - interval '1 minute' WHERE id = @id", ("id", pessoa.Id));
        (await _factory.SessaoContinuaAsync(pessoa.RefreshCookie)).ShouldBeTrue();
        (await EntrarAsync(pessoa)).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await DesfazerAsync(admin, pessoa)).DeveSerProblema(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task SuspenderOMestre_AvisaOsJogadoresSemOMotivo_EACampanhaContinua()
    {
        var admin = await _factory.CriarAdminAsync();
        var (mestre, jogador, campanha) = await MesaAsync();

        (await BloquearAsync(admin, mestre, 3, "Segredo da administração.")).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        var aviso = (await _factory.NotificacoesNoBancoAsync(jogador.Id)).Single(n => n.Tipo == "campaign_gm_suspended");
        aviso.Dados.ShouldNotContain("Segredo");
        (await _factory.GetAsync(jogador, $"/api/campaigns/{campanha}")).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await _factory.LerAsync(jogador, "/api/campaigns/canceled")).GetArrayLength().ShouldBe(0);

        (await DesfazerAsync(admin, mestre)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await _factory.GetAsync(mestre, "/api/me")).StatusCode.ShouldBe(HttpStatusCode.OK);
        _factory.Fila.Enfileiradas.Last(m => m.Para == mestre.Dados.Email).Assunto.ShouldContain("já pode entrar");
    }

    [Fact]
    public async Task BanirOMestre_CancelaACampanha_OJogadorLevaOQueVia_EDesfazerTrazDeVolta()
    {
        var admin = await _factory.CriarAdminAsync();
        var (mestre, jogador, campanha) = await MesaAsync();
        var ficha = await CriarFichaAsync(jogador, campanha);
        await CriarFichaAsync(mestre, campanha);
        await CriarDocumentoAsync(mestre, campanha, "Mapa público", "public");
        await CriarDocumentoAsync(mestre, campanha, "Plano secreto", "private");
        var espada = await CriarHomebrewAsync(mestre, campanha, "Espada", liberada: true);
        await CriarHomebrewAsync(mestre, campanha, "Escondida", liberada: false);

        (await BloquearAsync(admin, mestre, null, "Segredo da administração.")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await BloquearAsync(admin, mestre, 3)).DeveSerProblema(HttpStatusCode.Conflict);

        // Some de tudo.
        (await _factory.LerAsync(jogador, "/api/campaigns")).GetArrayLength().ShouldBe(0);
        foreach (var url in new[]
        {
            $"/api/campaigns/{campanha}", $"/api/campaigns/{campanha}/characters", $"/api/campaigns/{campanha}/documents/tree",
            $"/api/characters/{ficha}",
        })
        {
            (await _factory.GetAsync(jogador, url)).DeveSerProblema(HttpStatusCode.NotFound);
        }

        (await _factory.LerAsync(jogador, "/api/conversations")).GetArrayLength().ShouldBe(0);
        var email = _factory.Fila.Enfileiradas.Last(m => m.Para == jogador.Dados.Email);
        email.Texto.ShouldContain($"/campanhas/canceladas/{campanha}");
        email.Texto.ShouldNotContain("Segredo");

        // Só o que ele via.
        (await _factory.LerAsync(jogador, "/api/campaigns/canceled")).EnumerateArray().Single().GetProperty("id").GetGuid().ShouldBe(campanha);
        var url2 = $"/api/campaigns/canceled/{campanha}";
        var despedida = await _factory.LerAsync(jogador, url2);
        despedida.GetProperty("characters").EnumerateArray().Single().GetProperty("id").GetGuid().ShouldBe(ficha);
        Nomes(despedida, "documents", "title").ShouldBe(["Mapa público"]);
        Nomes(despedida, "homebrew", "name").ShouldBe(["Espada"]);
        var deFora = await _factory.CriarUsuarioELogarAsync();
        (await _factory.GetAsync(deFora, url2)).DeveSerProblema(HttpStatusCode.NotFound);
        (await _factory.MandarAsync(deFora, HttpMethod.Post, $"{url2}/save", new { })).DeveSerProblema(HttpStatusCode.NotFound);

        // Duas vezes não duplica.
        for (var i = 0; i < 2; i++)
        {
            (await _factory.MandarAsync(jogador, HttpMethod.Post, $"{url2}/save", new { homebrewIds = new[] { espada } }))
                .StatusCode.ShouldBe(HttpStatusCode.NoContent);
        }

        var salva = (await _factory.LerAsync(jogador, "/api/workshop/saves")).EnumerateArray().Single();
        salva.GetProperty("name").GetString().ShouldBe("Espada");
        salva.GetProperty("fromCampaign").GetBoolean().ShouldBeTrue();
        salva.GetProperty("deleted").GetBoolean().ShouldBeFalse();
        salva.GetProperty("author").GetProperty("nick").GetString().ShouldBe(mestre.Dados.Nick);
        (await _factory.LerAsync(jogador, url2)).GetProperty("homebrew")[0].GetProperty("isSaved").GetBoolean().ShouldBeTrue();

        (await DesfazerAsync(admin, mestre)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await _factory.GetAsync(jogador, $"/api/campaigns/{campanha}")).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await _factory.GetAsync(jogador, $"/api/characters/{ficha}")).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await _factory.TiposDeAvisoAsync(jogador)).ShouldContain("campaign_restored");
    }

    [Fact]
    public async Task CampanhaCancelada_SoEApagadaDepoisDe30Dias()
    {
        var admin = await _factory.CriarAdminAsync();
        var (mestre, jogador, campanha) = await MesaAsync();
        await BloquearAsync(admin, mestre, null);

        await LimparAsync();
        (await _factory.LerAsync(jogador, "/api/campaigns/canceled")).GetArrayLength().ShouldBe(1);

        await _factory.ExecutarNoBancoAsync(
            "UPDATE campaigns SET canceled_at = now() - interval '30 days 1 minute' WHERE id = @id", ("id", campanha));
        await LimparAsync();
        (await _factory.LerAsync(jogador, "/api/campaigns/canceled")).GetArrayLength().ShouldBe(0);
        (await _factory.LinhasDaCampanhaAsync(campanha)).Campanhas.ShouldBe(0);
        (await DesfazerAsync(admin, mestre)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await _factory.LerAsync(mestre, "/api/campaigns")).GetArrayLength().ShouldBe(0);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task JogadorComFichaEDocumento_ConsegueExcluirAConta(bool campanhaCancelada)
    {
        var admin = await _factory.CriarAdminAsync();
        var (mestre, jogador, campanha) = await MesaAsync();
        await CriarFichaAsync(jogador, campanha);
        await CriarDocumentoAsync(jogador, campanha, "Diário", "public");
        if (campanhaCancelada)
        {
            await BloquearAsync(admin, mestre, null);
        }

        (await _factory.MandarAsync(jogador, HttpMethod.Delete, "/api/me", new { password = jogador.Dados.Senha }))
            .StatusCode.ShouldBe(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task Banida_NaoEntraPeloGoogle_ENaoFazOutraContaComOMesmoEmail()
    {
        var admin = await _factory.CriarAdminAsync();
        var (pessoa, conta) = await _factory.CriarContaDoGoogleAsync();
        (await BloquearAsync(admin, pessoa, null)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await _factory.EntrarComGoogleAsync(conta)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        using var cliente = _factory.CriarCliente();
        (await cliente.PostAsJsonAsync("/api/auth/register", NovoUsuario.Gerar() with { Email = conta.Email }))
            .StatusCode.ShouldBe(HttpStatusCode.Conflict);
    }

    private async Task LimparAsync()
    {
        using var escopo = _factory.Services.CreateScope();
        await escopo.ServiceProvider.GetRequiredService<LimpezaDeCampanhasCanceladas>().ExecutarAsync(CancellationToken.None);
    }

    private async Task<(UsuarioLogado Mestre, UsuarioLogado Jogador, Guid Campanha)> MesaAsync()
    {
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = (await _factory.CriarCampanhaAsync(mestre)).Id;
        await _factory.AdicionarJogadorAsync(campanha, jogador);
        return (mestre, jogador, campanha);
    }

    private Task<Guid> CriarFichaAsync(UsuarioLogado dono, Guid campanha) =>
        CriarAsync(dono, $"/api/campaigns/{campanha}/characters", new { name = "Rowan", data = new { level = 1 } });

    private async Task CriarDocumentoAsync(UsuarioLogado dono, Guid campanha, string titulo, string visibilidade)
    {
        var id = await CriarAsync(dono, $"/api/campaigns/{campanha}/documents", new { title = titulo });
        (await _factory.MandarAsync(dono, HttpMethod.Put, $"/api/documents/{id}", new
        {
            title = titulo, content = new { type = "doc", content = Array.Empty<object>() }, visibility = visibilidade,
        })).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    private async Task<Guid> CriarHomebrewAsync(UsuarioLogado mestre, Guid campanha, string nome, bool liberada)
    {
        var url = $"/api/campaigns/{campanha}/homebrew";
        var id = await CriarAsync(mestre, url, new { type = "weapon", name = nome, data = new { damage = "1d8" } });
        if (liberada)
        {
            (await _factory.MandarAsync(mestre, HttpMethod.Put, $"{url}/{id}/visibility", new { visible = true }))
                .StatusCode.ShouldBe(HttpStatusCode.OK);
        }

        return id;
    }

    private async Task<Guid> CriarAsync(UsuarioLogado quem, string url, object corpo)
    {
        var resposta = await _factory.MandarAsync(quem, HttpMethod.Post, url, corpo);
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        return (await resposta.JsonAsync()).GetProperty("id").GetGuid();
    }

    private Task<HttpResponseMessage> BloquearAsync(UsuarioLogado admin, UsuarioLogado quem, int? dias, string motivo = "Regras do site.") =>
        _factory.MandarAsync(admin, HttpMethod.Post, $"{Admin}/accounts/{quem.Id}/block", new { days = dias, reason = motivo });

    private Task<HttpResponseMessage> DesfazerAsync(UsuarioLogado admin, UsuarioLogado quem) =>
        _factory.MandarAsync(admin, HttpMethod.Delete, $"{Admin}/accounts/{quem.Id}/block");

    private async Task<List<JsonElement>> ContasAsync(UsuarioLogado admin, string query) =>
        [.. (await _factory.LerAsync(admin, $"{Admin}/accounts?{query}")).GetProperty("items").EnumerateArray()];

    private async Task<HttpResponseMessage> EntrarAsync(UsuarioLogado quem, string? senha = null)
    {
        using var cliente = _factory.CriarCliente();
        return await cliente.PostAsJsonAsync("/api/auth/login", new { email = quem.Dados.Email, password = senha ?? quem.Dados.Senha });
    }

    private static List<string?> Nomes(JsonElement despedida, string lista, string campo) =>
        [.. despedida.GetProperty(lista).EnumerateArray().Select(i => i.GetProperty(campo).GetString())];
}
