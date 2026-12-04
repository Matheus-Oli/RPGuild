using System.Net.Http.Json;
using System.Text.Json;
using RPGuild.Application.Comum;

// Fica no namespace raiz dos testes (e não em Infra) para que estes métodos de extensão tenham precedência sobre os
// de mesmo nome do System.Net.Http.Json, que cada arquivo importa no topo.
namespace RPGuild.IntegrationTests;

/// <summary>
/// O JSON do contrato em inglês: as propriedades dos records e dos objetos anônimos dos testes ficam em português e o
/// <see cref="GlossarioDoContrato"/> (o mesmo da API) troca pelo nome do contrato ao enviar e ao ler.
/// </summary>
public static class JsonDoContrato
{
    public static readonly JsonSerializerOptions Opcoes = new(JsonSerializerDefaults.Web)
    {
        PropertyNamingPolicy = new GlossarioNosTestes(),
    };

    /// <summary>
    /// Os objetos anônimos dos testes têm campos em camelCase ("nome", "senha"): a primeira letra sobe para achar o
    /// nome no glossário, que usa o nome da propriedade C# (PascalCase).
    /// </summary>
    private sealed class GlossarioNosTestes : JsonNamingPolicy
    {
        public override string ConvertName(string name)
            => GlossarioDoContrato.Instancia.ConvertName(name.Length == 0 ? name : char.ToUpperInvariant(name[0]) + name[1..]);
    }

    public static Task<HttpResponseMessage> PostAsJsonAsync<T>(this HttpClient cliente, string? url, T valor, CancellationToken ct = default)
        => HttpClientJsonExtensions.PostAsJsonAsync(cliente, url, valor, Opcoes, ct);

    public static Task<HttpResponseMessage> PutAsJsonAsync<T>(this HttpClient cliente, string? url, T valor, CancellationToken ct = default)
        => HttpClientJsonExtensions.PutAsJsonAsync(cliente, url, valor, Opcoes, ct);

    public static Task<T?> ReadFromJsonAsync<T>(this HttpContent conteudo, CancellationToken ct = default)
        => HttpContentJsonExtensions.ReadFromJsonAsync<T>(conteudo, Opcoes, ct);

    public static Task<T?> GetFromJsonAsync<T>(this HttpClient cliente, string? url, CancellationToken ct = default)
        => HttpClientJsonExtensions.GetFromJsonAsync<T>(cliente, url, Opcoes, ct);
}
