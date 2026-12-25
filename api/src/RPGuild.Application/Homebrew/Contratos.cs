using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Homebrew;

/// <param name="Tipo">Um dos tipos do sistema da campanha (<see cref="RegrasDoHomebrew.TiposDoSistema"/>).</param>
/// <param name="Dados">A criação, sem id nem nome. No Call of Cthulhu, no formato da lista da ficha.</param>
public sealed record CriarCriacaoRequest(
    [property: JsonPropertyName("type")] string? Tipo,
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("data")] JsonElement? Dados);

public sealed record EditarCriacaoRequest(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("data")] JsonElement? Dados);

public sealed record LiberarCriacaoRequest([property: JsonPropertyName("visible")] bool? Liberada);

/// <param name="Partes">
/// O que entra na ficha e em que lista. No Call of Cthulhu não precisa: a criação já tem o formato da lista do tipo dela.
/// </param>
public sealed record DarCriacaoRequest(
    [property: JsonPropertyName("characterId")] Guid? FichaId,
    [property: JsonPropertyName("entries")] IReadOnlyList<ParteDaCriacao>? Partes = null);

/// <param name="Lista">O caminho da lista no <c>data</c> da ficha, como inventory.items.</param>
/// <param name="Dados">O item no formato dessa lista (o id é novo a cada vez).</param>
public sealed record ParteDaCriacao(
    [property: JsonPropertyName("list")] string? Lista,
    [property: JsonPropertyName("data")] JsonElement? Dados);

public sealed record CriacaoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("type")] string Tipo,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("visible")] bool Liberada,
    [property: JsonPropertyName("updatedAt")] DateTimeOffset AtualizadaEm);
