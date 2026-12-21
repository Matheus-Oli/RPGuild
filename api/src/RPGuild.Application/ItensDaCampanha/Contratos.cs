using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.ItensDaCampanha;

/// <param name="Dados">O item no formato do inventário da ficha de D&amp;D 2024 (sem id).</param>
public sealed record SalvarItemDaCampanhaRequest(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("data")] JsonElement? Dados);

public sealed record ItemDaCampanhaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("updatedAt")] DateTimeOffset AtualizadoEm);
