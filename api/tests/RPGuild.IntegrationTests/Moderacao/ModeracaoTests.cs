using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Npgsql;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Moderacao;

[Collection(IntegrationCollection.Name)]
public sealed class ModeracaoTests(PostgresFixture postgres) : IDisposable
{
    private const string Oficina = "/api/workshop";
    private const string Admin = "/api/admin";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Admin_SoContaMarcadaEntra_EOPerfilDizSeEh()
    {
        var (admin, comum) = await _factory.CriarDoisUsuariosLogadosAsync();
        var item = await PublicarAsync(comum);
        string[] rotas = ["reports", "decisions", "history"];

        foreach (var rota in rotas)
        {
            (await _factory.GetAsync(admin, $"{Admin}/{rota}")).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        }

        (await PostAsync(comum, Decidir(item), new { action = "ignore" })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await PostAsync(comum, Previa(item), new { action = "ignore" })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await PostAsync(comum, Responder(Guid.NewGuid()), new { accepted = true })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        using var anonimo = _factory.CreateClient();
        (await anonimo.GetAsync($"{Admin}/reports")).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);

        // O mesmo token passa a valer: a marca é lida do banco.
        await MarcarAdminAsync(admin);
        foreach (var rota in rotas)
        {
            (await _factory.GetAsync(admin, $"{Admin}/{rota}")).StatusCode.ShouldBe(HttpStatusCode.OK);
        }

        (await GetAsync(admin, "/api/me")).GetProperty("isAdmin").GetBoolean().ShouldBeTrue();
        (await GetAsync(comum, "/api/me")).GetProperty("isAdmin").GetBoolean().ShouldBeFalse();
    }

    [Fact]
    public async Task Denunciar_UmaPorPessoa_NaoAPropria_EAvisaOAdminUmaVez()
    {
        var (admin, autor, a, b) = await QuatroAsync();
        var item = await PublicarAsync(autor);

        (await DenunciarAsync(autor, item)).DeveSerProblema(HttpStatusCode.Conflict);
        (await DenunciarAsync(a, item, "nada")).DeveSerProblema(HttpStatusCode.BadRequest);
        (await DenunciarAsync(a, item)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await DenunciarAsync(a, item)).DeveSerProblema(HttpStatusCode.Conflict);
        (await DenunciarAsync(b, item, "spam")).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await GetAsync(a, Link(item))).GetProperty("isReported").GetBoolean().ShouldBeTrue();
        (await GetAsync(autor, Link(item))).GetProperty("isReported").GetBoolean().ShouldBeFalse();

        var aberta = (await GetAsync(admin, $"{Admin}/reports")).EnumerateArray().Single(i => Id(i) == Id(item));
        aberta.GetProperty("reports").EnumerateArray().Select(d => d.GetProperty("reason").GetString()).ShouldBe(["copy", "spam"]);
        (await TiposAsync(admin)).Count(t => t == "workshop_item_reported").ShouldBe(1);
        (await TiposAsync(autor)).ShouldNotContain("workshop_item_reported");
    }

    [Fact]
    public async Task TirarDoAr_SomeParaOsOutros_FicaComOAutor_ENaoVoltaPelaVisibilidade()
    {
        var (admin, autor, a, b) = await QuatroAsync();
        var item = await PublicarAsync(autor);
        (await PostAsync(b, $"{Link(item)}/save", new { })).StatusCode.ShouldBe(HttpStatusCode.OK);
        await DenunciarAsync(a, item);

        var emails = _factory.EmailsPara(autor);
        var decisao = new { action = "remove", reason = "copy", comment = "É igual ao livro." };
        var previa = await JsonAsync(await PostAsync(admin, Previa(item), decisao));
        previa.GetProperty("text").GetString()!.ShouldContain("É igual ao livro.");
        _factory.EmailsPara(autor).ShouldBe(emails);
        (await PostAsync(admin, Decidir(item), decisao)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await _factory.GetAsync(b, Link(item))).DeveSerProblema(HttpStatusCode.NotFound);
        var nick = item.GetProperty("author").GetProperty("nick").GetString();
        (await GetAsync(b, $"{Oficina}/users/{nick}")).GetArrayLength().ShouldBe(0);
        (await GetAsync(b, $"/api/users/{nick}")).GetProperty("workshopCount").GetInt32().ShouldBe(0);
        (await GetAsync(b, $"{Oficina}/community?search={nick}")).GetProperty("items").GetArrayLength().ShouldBe(0);
        (await DenunciarAsync(b, item)).DeveSerProblema(HttpStatusCode.NotFound);

        var decisaoId = await RemocaoAsync(autor);
        (await PutAsync(autor, $"{Oficina}/{Id(item)}/visibility", new { @public = true })).DeveSerProblema(HttpStatusCode.Conflict);

        // Quem salvou fica com a cópia, sem receber o que o autor mudar depois.
        (await PutAsync(autor, $"{Oficina}/{Id(item)}", new { name = "Outra", data = new { damage = "9d6" } })).StatusCode.ShouldBe(HttpStatusCode.OK);
        var salva = (await GetAsync(b, $"{Oficina}/saves")).EnumerateArray().Single();
        salva.GetProperty("deleted").GetBoolean().ShouldBeFalse();
        salva.GetProperty("hasUpdate").GetBoolean().ShouldBeFalse();
        (await PutAsync(b, $"{Oficina}/saves/{Id(salva)}/update", new { })).DeveSerProblema(HttpStatusCode.Conflict);
        (await TiposAsync(b)).ShouldNotContain("workshop_item_updated");

        var email = _factory.Fila.Enfileiradas.Last(m => m.Para == autor.Dados.Email);
        email.Texto.ShouldContain("É igual ao livro.");
        email.Texto.ShouldContain($"/moderacao/{decisaoId}");
        email.Texto.ShouldNotContain(a.Dados.Nick);
        (await TiposAsync(autor)).ShouldContain("workshop_item_moderated");
        // O comentário só vai no e-mail e na página da decisão.
        (await _factory.NotificacoesNoBancoAsync(autor.Id)).ShouldAllBe(n => !n.Dados.Contains("livro."));

        (await GetAsync(admin, $"{Admin}/reports")).EnumerateArray().ShouldNotContain(i => Id(i) == Id(item));
        (await PostAsync(admin, Decidir(item), decisao)).DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Contestar_SoOAutor_UmaVez_EAceitarPoeNoArDeNovo()
    {
        var (admin, autor, a, _) = await QuatroAsync();
        var item = await PublicarAsync(autor);
        await DenunciarAsync(a, item);
        await PostAsync(admin, Decidir(item), new { action = "remove", reason = "copy", comment = "Parece cópia." });
        var id = await RemocaoAsync(autor);
        var decisao = $"/api/moderation/{id}";

        (await _factory.GetAsync(a, decisao)).DeveSerProblema(HttpStatusCode.NotFound);
        (await PostAsync(a, $"{decisao}/appeal", new { text = "Oi" })).DeveSerProblema(HttpStatusCode.NotFound);
        (await GetAsync(autor, decisao)).GetProperty("appeal").ValueKind.ShouldBe(JsonValueKind.Null);
        (await PostAsync(admin, Responder(id), new { accepted = true })).DeveSerProblema(HttpStatusCode.Conflict);

        (await PostAsync(autor, $"{decisao}/appeal", new { text = " " })).DeveSerProblema(HttpStatusCode.BadRequest);
        (await PostAsync(autor, $"{decisao}/appeal", new { text = "Fui eu que fiz." })).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await PostAsync(autor, $"{decisao}/appeal", new { text = "De novo." })).DeveSerProblema(HttpStatusCode.Conflict);
        (await TiposAsync(admin)).ShouldContain("moderation_appeal_received");
        (await DecisoesAsync(admin, "?appealed=true")).ShouldContain(id);
        (await DecisoesAsync(admin)).ShouldNotContain(id);

        (await PostAsync(admin, Responder(id), new { accepted = true, comment = "Tem razão." })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await PostAsync(admin, Responder(id), new { accepted = false })).DeveSerProblema(HttpStatusCode.Conflict);
        (await GetAsync(a, Link(item))).GetProperty("name").GetString().ShouldBe("Lâmina");
        (await GetAsync(autor, decisao)).GetProperty("appeal").GetProperty("answer").GetString().ShouldBe("Tem razão.");
        _factory.Fila.Enfileiradas.Last(m => m.Para == autor.Dados.Email).Texto.ShouldContain("Tem razão.");
        (await DecisoesAsync(admin)).ShouldContain(id);

        (await GetAsync(admin, $"{Admin}/history")).GetProperty("items").EnumerateArray().Take(2)
            .Select(h => h.GetProperty("type").GetString()).ShouldBe(["appeal_accepted", "item_removed"]);
    }

    [Fact]
    public async Task Ignorar_NaoAvisaOAutor_EAdvertirDeixaNoAr()
    {
        var (admin, autor, a, b) = await QuatroAsync();
        var item = await PublicarAsync(autor);
        await DenunciarAsync(a, item);
        var emails = _factory.EmailsPara(autor);

        (await PostAsync(admin, Decidir(item), new { action = "warn", reason = "copy" })).DeveSerProblema(HttpStatusCode.BadRequest);
        (await PostAsync(admin, Previa(item), new { action = "ignore" })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await PostAsync(admin, Decidir(item), new { action = "ignore" })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await TiposAsync(autor)).ShouldNotContain("workshop_item_moderated");
        _factory.EmailsPara(autor).ShouldBe(emails);
        (await _factory.GetAsync(autor, $"/api/moderation/{(await DecisoesAsync(admin))[0]}")).DeveSerProblema(HttpStatusCode.NotFound);

        // Outra pessoa denuncia: abre de novo.
        await DenunciarAsync(b, item);
        (await PostAsync(admin, Decidir(item), new { action = "warn", reason = "spam", comment = "Sem propaganda." })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await TiposAsync(autor)).ShouldContain("workshop_item_moderated");
        (await GetAsync(b, Link(item))).GetProperty("removalId").ValueKind.ShouldBe(JsonValueKind.Null);
    }

    [Fact]
    public async Task ApagarACriacao_TiraDasAbertas_EADecisaoFica()
    {
        var (admin, autor, a, b) = await QuatroAsync();
        var item = await PublicarAsync(autor);
        await DenunciarAsync(a, item);
        await PostAsync(admin, Decidir(item), new { action = "warn", reason = "other", comment = "Ajuste o texto." });
        await DenunciarAsync(b, item);

        (await _factory.DeleteAsync(autor, $"{Oficina}/{Id(item)}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await GetAsync(admin, $"{Admin}/reports")).EnumerateArray().ShouldNotContain(i => Id(i) == Id(item));
        (await GetAsync(admin, $"{Admin}/decisions")).GetProperty("items")[0].GetProperty("name").GetString().ShouldBe("Lâmina");
    }

    private async Task<(UsuarioLogado Admin, UsuarioLogado Autor, UsuarioLogado A, UsuarioLogado B)> QuatroAsync()
    {
        var usuarios = await _factory.CriarUsuariosLogadosAsync(4);
        await MarcarAdminAsync(usuarios[0]);
        return (usuarios[0], usuarios[1], usuarios[2], usuarios[3]);
    }

    private async Task MarcarAdminAsync(UsuarioLogado usuario)
    {
        await using var conexao = new NpgsqlConnection(_factory.ConnectionString);
        await conexao.OpenAsync();
        await using var comando = new NpgsqlCommand("UPDATE users SET is_admin = true WHERE id = @id", conexao);
        comando.Parameters.AddWithValue("id", usuario.Id);
        await comando.ExecuteNonQueryAsync();
    }

    private async Task<JsonElement> PublicarAsync(UsuarioLogado autor)
    {
        var resposta = await PostAsync(
            autor, Oficina, new { system = "coc", type = "weapon", name = "Lâmina", data = new { damage = "1d6" }, @public = true });
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        return await JsonAsync(resposta);
    }

    private Task<HttpResponseMessage> DenunciarAsync(UsuarioLogado quem, JsonElement item, string motivo = "copy") =>
        PostAsync(quem, $"{Link(item)}/report", new { reason = motivo, text = "Olhe o capítulo 5." });

    private async Task<Guid> RemocaoAsync(UsuarioLogado autor) =>
        (await GetAsync(autor, Oficina)).EnumerateArray().Single().GetProperty("removalId").GetGuid();

    private async Task<List<Guid>> DecisoesAsync(UsuarioLogado admin, string query = "") =>
        [.. (await GetAsync(admin, $"{Admin}/decisions{query}")).GetProperty("items").EnumerateArray().Select(Id)];

    private async Task<List<string>> TiposAsync(UsuarioLogado logado) =>
        [.. (await _factory.NotificacoesNoBancoAsync(logado.Id)).Select(n => n.Tipo)];

    private static Guid Id(JsonElement item) => item.GetProperty("id").GetGuid();

    private static string Link(JsonElement item) => $"{Oficina}/link/{item.GetProperty("code").GetString()}";

    private static string Decidir(JsonElement item) => $"{Admin}/reports/{Id(item)}/decision";

    private static string Previa(JsonElement item) => $"{Admin}/reports/{Id(item)}/preview";

    private static string Responder(Guid decisao) => $"{Admin}/decisions/{decisao}/appeal-answer";

    private async Task<JsonElement> GetAsync(UsuarioLogado logado, string url)
    {
        var resposta = await _factory.GetAsync(logado, url);
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        return await JsonAsync(resposta);
    }

    private async Task<HttpResponseMessage> PostAsync(UsuarioLogado logado, string url, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PostAsJsonAsync(url, corpo);
    }

    private async Task<HttpResponseMessage> PutAsync(UsuarioLogado logado, string url, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PutAsJsonAsync(url, corpo);
    }

    private static async Task<JsonElement> JsonAsync(HttpResponseMessage resposta) =>
        JsonDocument.Parse(await resposta.Content.ReadAsStringAsync()).RootElement;
}
