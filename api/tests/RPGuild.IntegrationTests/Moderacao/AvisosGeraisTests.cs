using System.Net;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using RPGuild.Application.AvisosGerais;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Infra;
using static RPGuild.IntegrationTests.Moderacao.AdministracaoDeTeste;

namespace RPGuild.IntegrationTests.Moderacao;

[Collection(IntegrationCollection.Name)]
public sealed class AvisosGeraisTests(PostgresFixture postgres) : IDisposable
{
    private const string Avisos = $"{Admin}/announcements";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Publicar_AbreParaQuemJaTinhaConta_AteFechar_SemEmail()
    {
        var admin = await _factory.CriarAdminAsync();
        var pessoa = await _factory.CriarUsuarioELogarAsync();
        await using var hub = await ConexaoNoHub.AbrirAsync(_factory, pessoa.AccessToken);
        var emails = _factory.EmailsPara(pessoa);

        (await _factory.GetAsync(pessoa, Avisos)).DeveSerProblema(HttpStatusCode.Forbidden);
        (await CriarAsync(pessoa, "Oi")).DeveSerProblema(HttpStatusCode.Forbidden);
        (await CriarAsync(admin, " ")).DeveSerProblema(HttpStatusCode.BadRequest);
        var titulo = Titulo();
        (await CriarAsync(admin, titulo)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        await hub.EsperarAsync("AnnouncementsChanged");
        var aviso = await DaListaAsync(admin, titulo);
        var id = aviso.GetProperty("id").GetGuid();
        (await PendentesAsync(pessoa)).ShouldBe([titulo]);
        (await _factory.LerAsync(pessoa, $"/api/announcements/{id}")).GetProperty("text").GetString().ShouldBe("O site para às 22h.");
        _factory.EmailsPara(pessoa).ShouldBe(emails);
        // Quem criou a conta depois não recebe um aviso velho.
        (await PendentesAsync(await _factory.CriarUsuarioELogarAsync())).ShouldNotContain(titulo);

        for (var i = 0; i < 2; i++)
        {
            (await _factory.MandarAsync(pessoa, HttpMethod.Post, $"/api/announcements/{id}/read")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        }

        (await PendentesAsync(pessoa)).ShouldNotContain(titulo);
        (await NoSininhoAsync(pessoa, id)).Single().Lida.ShouldBeTrue();
        aviso = await DaListaAsync(admin, titulo);
        aviso.GetProperty("reads").GetInt32().ShouldBe(1);
        aviso.GetProperty("audience").GetInt32().ShouldBeGreaterThanOrEqualTo(2);
    }

    [Fact]
    public async Task EditarERetirar_MudamOPopUpEOSininho()
    {
        var admin = await _factory.CriarAdminAsync();
        var pessoa = await _factory.CriarUsuarioELogarAsync();
        var (antigo, novo) = (Titulo(), Titulo());
        await CriarAsync(admin, antigo);
        var id = (await DaListaAsync(admin, antigo)).GetProperty("id").GetGuid();

        (await _factory.MandarAsync(admin, HttpMethod.Put, $"{Avisos}/{id}", new { title = novo, text = "Mudou." }))
            .StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await PendentesAsync(pessoa)).ShouldBe([novo]);
        (await NoSininhoAsync(pessoa, id)).Single().Dados.ShouldContain(novo);

        (await _factory.MandarAsync(admin, HttpMethod.Delete, $"{Avisos}/{id}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await PendentesAsync(pessoa)).ShouldBeEmpty();
        (await NoSininhoAsync(pessoa, id)).ShouldBeEmpty();
        (await _factory.GetAsync(pessoa, $"/api/announcements/{id}")).DeveSerProblema(HttpStatusCode.NotFound);
        (await _factory.MandarAsync(admin, HttpMethod.Delete, $"{Avisos}/{id}")).DeveSerProblema(HttpStatusCode.NotFound);
        // Fechar um que acabou de sair do ar não dá erro.
        (await _factory.MandarAsync(pessoa, HttpMethod.Post, $"/api/announcements/{id}/read")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task Agendado_SoSaiNaHora_EUmaVezSo()
    {
        var admin = await _factory.CriarAdminAsync();
        var pessoa = await _factory.CriarUsuarioELogarAsync();
        var titulo = Titulo();
        await CriarAsync(admin, titulo, DateTimeOffset.UtcNow.AddHours(2));
        var id = (await DaListaAsync(admin, titulo)).GetProperty("id").GetGuid();

        await PublicarVencidosAsync();
        (await PendentesAsync(pessoa)).ShouldBeEmpty();
        (await _factory.GetAsync(pessoa, $"/api/announcements/{id}")).DeveSerProblema(HttpStatusCode.NotFound);

        await _factory.ExecutarNoBancoAsync("UPDATE announcements SET publish_at = now() WHERE id = @id", ("id", id));
        await PublicarVencidosAsync();
        await PublicarVencidosAsync();
        (await PendentesAsync(pessoa)).ShouldBe([titulo]);
        (await NoSininhoAsync(pessoa, id)).Count.ShouldBe(1);

        // Um agendado retirado some de vez.
        var outro = Titulo();
        await CriarAsync(admin, outro, DateTimeOffset.UtcNow.AddHours(2));
        var outroId = (await DaListaAsync(admin, outro)).GetProperty("id").GetGuid();
        await _factory.MandarAsync(admin, HttpMethod.Delete, $"{Avisos}/{outroId}");
        (await _factory.LerAsync(admin, Avisos)).GetProperty("items").EnumerateArray()
            .ShouldNotContain(a => a.GetProperty("id").GetGuid() == outroId);
    }

    [Fact]
    public async Task VisaoGeral_ContaOQueExiste_EMedeOServidor()
    {
        var admin = await _factory.CriarAdminAsync();
        var antes = await _factory.LerAsync(admin, $"{Admin}/overview");
        await _factory.CriarCampanhaAsync(admin);
        Directory.CreateDirectory(_factory.PastaDasMusicas);
        var arquivo = Path.Combine(_factory.PastaDasMusicas, ".backup-status");
        try
        {
            await File.WriteAllTextAsync(arquivo, "falhou 1766000000 envio do banco\n");
            var depois = await _factory.LerAsync(admin, $"{Admin}/overview");

            Total(depois, "campaigns").ShouldBe(Total(antes, "campaigns") + 1);
            depois.GetProperty("active7").GetInt32().ShouldBeGreaterThanOrEqualTo(1);
            var hoje = depois.GetProperty("growth").EnumerateArray().Last();
            hoje.GetProperty("campaigns").GetInt32().ShouldBeGreaterThanOrEqualTo(1);
            depois.GetProperty("systems").EnumerateArray().Count().ShouldBe(3);
            var uso = depois.GetProperty("usage");
            uso.GetProperty("database").GetProperty("used").GetInt64().ShouldBeGreaterThan(0);
            // Sem Supabase, não há o que medir nas imagens.
            uso.GetProperty("images").GetProperty("used").ValueKind.ShouldBe(JsonValueKind.Null);
            var backup = depois.GetProperty("backup");
            backup.GetProperty("ok").GetBoolean().ShouldBeFalse();
            backup.GetProperty("step").GetString().ShouldBe("envio do banco");
        }
        finally
        {
            File.Delete(arquivo);
        }
    }

    private static int Total(JsonElement visao, string campo) => visao.GetProperty(campo).GetProperty("total").GetInt32();

    private static string Titulo() => $"Aviso {Guid.NewGuid():N}";

    private Task<HttpResponseMessage> CriarAsync(UsuarioLogado quem, string titulo, DateTimeOffset? publicarEm = null) =>
        _factory.MandarAsync(quem, HttpMethod.Post, Avisos, new { title = titulo, text = "O site para às 22h.", publishAt = publicarEm });

    private async Task<JsonElement> DaListaAsync(UsuarioLogado admin, string titulo) =>
        (await _factory.LerAsync(admin, Avisos)).GetProperty("items").EnumerateArray().Single(a => a.GetProperty("title").GetString() == titulo);

    private async Task<List<string?>> PendentesAsync(UsuarioLogado quem) =>
        [.. (await _factory.LerAsync(quem, "/api/announcements/pending")).EnumerateArray().Select(a => a.GetProperty("title").GetString())];

    private async Task<List<NotificacaoNoBanco>> NoSininhoAsync(UsuarioLogado quem, Guid aviso) =>
        [.. (await _factory.NotificacoesNoBancoAsync(quem.Id)).Where(n => n.Tipo == "announcement" && n.Dados.Contains(aviso.ToString()))];

    private async Task PublicarVencidosAsync()
    {
        using var escopo = _factory.Services.CreateScope();
        await escopo.ServiceProvider.GetRequiredService<PublicacaoDeAvisos>().ExecutarAsync(CancellationToken.None);
    }
}
