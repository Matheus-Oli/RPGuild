using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Tecnosferas;

/// <param name="Tipo">"mnemosphere" ou "hoplosphere" (só na criação; na edição não muda).</param>
/// <param name="Dados">Mnemosfera: <c>{classCatalog, skills, heroic, notes}</c>. Hoplosfera: <c>{catalog, notes}</c>.</param>
public sealed record SalvarEsferaRequest(
    [property: JsonPropertyName("kind")] string? Tipo,
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("data")] JsonElement? Dados);

public sealed record EsferaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("kind")] string Tipo,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("updatedAt")] DateTimeOffset AtualizadoEm);

/// <summary>
/// Do baú para a ficha: o mestre para qualquer ficha de jogador; um jogador, só para a própria.
/// </summary>
public sealed record PegarEsferaRequest([property: JsonPropertyName("characterId")] Guid? FichaId);

/// <summary>
/// Da ficha para o baú (<c>sphereId</c> = o id da esfera na ficha).
/// </summary>
public sealed record GuardarEsferaRequest(
    [property: JsonPropertyName("characterId")] Guid? FichaId,
    [property: JsonPropertyName("sphereId")] string? EsferaId);
