using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Oficina;

/// <param name="Sistema">O slug do sistema (coc, dnd2024 ou fu).</param>
/// <param name="Dados">A criação, no mesmo formato do homebrew da campanha.</param>
public sealed record PublicarItemRequest(
    [property: JsonPropertyName("system")] string? Sistema,
    [property: JsonPropertyName("type")] string? Tipo,
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("data")] JsonElement? Dados,
    [property: JsonPropertyName("public")] bool? Publica);

public sealed record EditarItemRequest(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("data")] JsonElement? Dados);

public sealed record VisibilidadeDoItemRequest([property: JsonPropertyName("public")] bool? Publica);

/// <param name="Itens">Ids de itens de quem pede.</param>
/// <param name="Salvos">Ids de cópias salvas por quem pede.</param>
public sealed record LevarDaOficinaRequest(
    [property: JsonPropertyName("items")] IReadOnlyList<Guid>? Itens,
    [property: JsonPropertyName("saves")] IReadOnlyList<Guid>? Salvos);

/// <param name="Levadas">Quantas criações entraram na campanha.</param>
/// <param name="Repetidas">Quantas a campanha já tinha iguais e ficaram de fora.</param>
public sealed record LevadasDaOficinaResponse(
    [property: JsonPropertyName("added")] int Levadas,
    [property: JsonPropertyName("skipped")] int Repetidas);

public sealed record AutorDoItemResponse(
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("nick")] string Nick,
    [property: JsonPropertyName("avatarUrl")] string? AvatarUrl);

/// <param name="Codigo">O do link, que também é como outra pessoa salva o item.</param>
/// <param name="Salvamentos">Quantas pessoas salvaram.</param>
/// <param name="Meu">Quem pede é o autor.</param>
/// <param name="SalvoId">A cópia de quem pede, ou null.</param>
/// <param name="Denunciado">Quem pede já denunciou.</param>
/// <param name="RemocaoId">A decisão da moderação que tirou do ar, ou null. Só o autor recebe um item assim.</param>
public sealed record ItemDaOficinaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("system")] string Sistema,
    [property: JsonPropertyName("type")] string Tipo,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("public")] bool Publica,
    [property: JsonPropertyName("code")] string Codigo,
    [property: JsonPropertyName("saves")] int Salvamentos,
    [property: JsonPropertyName("isMine")] bool Meu,
    [property: JsonPropertyName("saveId")] Guid? SalvoId,
    [property: JsonPropertyName("isReported")] bool Denunciado,
    [property: JsonPropertyName("removalId")] Guid? RemocaoId,
    [property: JsonPropertyName("author")] AutorDoItemResponse Autor,
    [property: JsonPropertyName("updatedAt")] DateTimeOffset AtualizadoEm);

/// <param name="TemMais">Há outra página.</param>
public sealed record PaginaDaComunidadeResponse(
    [property: JsonPropertyName("items")] IReadOnlyList<ItemDaOficinaResponse> Itens,
    [property: JsonPropertyName("hasMore")] bool TemMais);

/// <param name="Mudou">O autor mudou o item depois desta cópia: dá para atualizar.</param>
/// <param name="Apagado">O autor apagou o item. A cópia fica.</param>
/// <param name="DeCampanha">Veio de uma campanha cancelada: nunca esteve na oficina do autor.</param>
/// <param name="Autor">Null se a conta não existe mais.</param>
public sealed record ItemSalvoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("system")] string Sistema,
    [property: JsonPropertyName("type")] string Tipo,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("hasUpdate")] bool Mudou,
    [property: JsonPropertyName("deleted")] bool Apagado,
    [property: JsonPropertyName("fromCampaign")] bool DeCampanha,
    [property: JsonPropertyName("author")] AutorDoItemResponse? Autor,
    [property: JsonPropertyName("savedAt")] DateTimeOffset SalvoEm);
