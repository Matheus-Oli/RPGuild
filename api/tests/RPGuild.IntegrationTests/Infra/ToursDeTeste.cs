using System.Net.Http.Json;
using Npgsql;

namespace RPGuild.IntegrationTests.Infra;

public static class ToursDeTeste
{
    public static string Url(string tour) => $"/api/me/tours/{tour}";

    public static async Task<HttpResponseMessage> MarcarVistoAsync(
        this RPGuildApiFactory factory, UsuarioLogado logado, string tour, int versao)
    {
        using var cliente = factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PutAsJsonAsync(Url(tour), new { versao });
    }

    public static async Task<TourNoBanco?> TourNoBancoAsync(this RPGuildApiFactory factory, Guid userId, string tour)
    {
        await using var conexao = new NpgsqlConnection(factory.ConnectionString);
        await conexao.OpenAsync();
        await using var comando = new NpgsqlCommand(
            "SELECT versao, visto_em FROM user_tours WHERE user_id = @user AND tour = @tour",
            conexao);
        comando.Parameters.AddWithValue("user", userId);
        comando.Parameters.AddWithValue("tour", tour);

        await using var leitor = await comando.ExecuteReaderAsync();
        if (!await leitor.ReadAsync())
        {
            return null;
        }

        return new TourNoBanco(leitor.GetInt32(0), leitor.GetFieldValue<DateTimeOffset>(1));
    }
}

public sealed record TourNoBanco(int Versao, DateTimeOffset VistoEm);
