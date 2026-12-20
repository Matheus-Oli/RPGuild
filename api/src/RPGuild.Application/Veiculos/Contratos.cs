using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Veiculos;

/// <param name="Dados">A ficha do veículo, no formato do modelo de NPC do front. O nível não vem daqui: sai do grupo.</param>
public sealed record SalvarVeiculoRequest(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("data")] JsonElement? Dados);

public sealed record VeiculoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("battle")] JsonElement Batalha,
    [property: JsonPropertyName("updatedAt")] DateTimeOffset AtualizadoEm);

/// <summary>
/// Liga ou desliga o modo veículo (só o mestre).
/// </summary>
public sealed record ModoDoVeiculoRequest([property: JsonPropertyName("active")] bool? Ativo);

/// <summary>
/// Declara o papel de uma ficha na batalha: <c>crew</c> (tripulante), <c>solo</c> (personagem individual, só piloto com
/// veículo pessoal) ou nulo (sai da cena).
/// </summary>
public sealed record TripulacaoRequest(
    [property: JsonPropertyName("characterId")] Guid? FichaId,
    [property: JsonPropertyName("role")] string? Papel);

/// <summary>
/// Os números de agora do veículo na batalha: <c>hp</c> e <c>mp</c> (nulo = cheio), <c>statuses</c> (seis booleanos) e
/// <c>surrendered</c>. Só as chaves que vierem mudam.
/// </summary>
public sealed record EstadoDoVeiculoRequest([property: JsonPropertyName("state")] JsonElement? Estado);
