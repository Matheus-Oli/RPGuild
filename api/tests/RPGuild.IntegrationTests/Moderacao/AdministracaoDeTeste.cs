using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Npgsql;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Moderacao;

public static class AdministracaoDeTeste
{
    public const string Admin = "/api/admin";

    public static async Task<UsuarioLogado> CriarAdminAsync(this RPGuildApiFactory factory)
    {
        var admin = await factory.CriarUsuarioELogarAsync();
        await factory.ExecutarNoBancoAsync("UPDATE users SET is_admin = true WHERE id = @id", ("id", admin.Id));
        return admin;
    }

    public static async Task ExecutarNoBancoAsync(this RPGuildApiFactory factory, string sql, params (string Nome, object Valor)[] parametros)
    {
        await using var conexao = new NpgsqlConnection(factory.ConnectionString);
        await conexao.OpenAsync();
        await using var comando = new NpgsqlCommand(sql, conexao);
        foreach (var (nome, valor) in parametros)
        {
            comando.Parameters.AddWithValue(nome, valor);
        }

        await comando.ExecuteNonQueryAsync();
    }

    public static async Task<JsonElement> LerAsync(this RPGuildApiFactory factory, UsuarioLogado logado, string url)
    {
        var resposta = await factory.GetAsync(logado, url);
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        return await resposta.JsonAsync();
    }

    public static async Task<HttpResponseMessage> MandarAsync(
        this RPGuildApiFactory factory, UsuarioLogado logado, HttpMethod metodo, string url, object? corpo = null)
    {
        using var cliente = factory.CriarClienteAutenticado(logado.AccessToken);
        using var requisicao = new HttpRequestMessage(metodo, url) { Content = corpo is null ? null : JsonContent.Create(corpo) };
        return await cliente.SendAsync(requisicao);
    }

    public static async Task<JsonElement> JsonAsync(this HttpResponseMessage resposta) =>
        JsonDocument.Parse(await resposta.Content.ReadAsStringAsync()).RootElement;

    public static async Task<List<string>> TiposDeAvisoAsync(this RPGuildApiFactory factory, UsuarioLogado logado) =>
        [.. (await factory.NotificacoesNoBancoAsync(logado.Id)).Select(n => n.Tipo)];
}
