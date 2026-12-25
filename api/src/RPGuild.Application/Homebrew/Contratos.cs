using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Homebrew;

/// <param name="Tipo">weapon, spell, skill, item ou occupation.</param>
/// <param name="Dados">A criação no formato da lista da ficha de Call of Cthulhu (sem id nem nome).</param>
public sealed record CriarCriacaoRequest(
    [property: JsonPropertyName("type")] string? Tipo,
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("data")] JsonElement? Dados);

public sealed record EditarCriacaoRequest(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("data")] JsonElement? Dados);

public sealed record LiberarCriacaoRequest([property: JsonPropertyName("visible")] bool? Liberada);

public sealed record DarCriacaoRequest([property: JsonPropertyName("characterId")] Guid? FichaId);

public sealed record CriacaoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("type")] string Tipo,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("visible")] bool Liberada,
    [property: JsonPropertyName("updatedAt")] DateTimeOffset AtualizadaEm);
