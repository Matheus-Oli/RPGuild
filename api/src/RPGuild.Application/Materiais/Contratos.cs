using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Materiais;

/// <summary>
/// Criar ou editar um material do estoque da campanha (o mesmo corpo nos dois).
/// </summary>
public sealed record SalvarMaterialRequest(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("unitValue")] int? ValorUnitario,
    [property: JsonPropertyName("quantity")] int? Quantidade,
    [property: JsonPropertyName("note")] string? Nota);

public sealed record MaterialResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("unitValue")] int ValorUnitario,
    [property: JsonPropertyName("quantity")] int Quantidade,
    [property: JsonPropertyName("note")] string Nota,
    [property: JsonPropertyName("updatedAt")] DateTimeOffset AtualizadoEm);

/// <summary>
/// O mestre passa unidades do estoque para a ficha de um jogador.
/// </summary>
public sealed record DarMaterialRequest(
    [property: JsonPropertyName("characterId")] Guid? FichaId,
    [property: JsonPropertyName("quantity")] int? Quantidade);

/// <summary>
/// O mestre recolhe unidades de um material da ficha de um jogador para o estoque.
/// </summary>
public sealed record RecolherMaterialRequest(
    [property: JsonPropertyName("characterId")] Guid? FichaId,
    [property: JsonPropertyName("materialId")] string? MaterialId,
    [property: JsonPropertyName("quantity")] int? Quantidade);

/// <summary>
/// Um material da ficha usado no pedido: o id dele na ficha e quantas unidades.
/// </summary>
public sealed record MaterialDoPedidoRequest(
    [property: JsonPropertyName("id")] string? Id,
    [property: JsonPropertyName("quantity")] int? Quantidade);

/// <param name="TipoDeArtesao">"npc" (artesão NPC, cobra 10% do custo em zenit), "artifact" ou "pc" (sem custo).</param>
/// <param name="Itens">O esboço: um item do inventário (dois numa arma mutável), no formato do <c>data.inventory.items</c>.</param>
public sealed record CriarPedidoRequest(
    [property: JsonPropertyName("crafterKind")] string? TipoDeArtesao,
    [property: JsonPropertyName("crafterNote")] string? NotaDoArtesao,
    [property: JsonPropertyName("materials")] IReadOnlyList<MaterialDoPedidoRequest>? Materiais,
    [property: JsonPropertyName("items")] JsonElement? Itens,
    [property: JsonPropertyName("note")] string? Nota);

public sealed record RecusarPedidoRequest([property: JsonPropertyName("note")] string? Nota);

public sealed record MaterialUsadoResponse(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("unitValue")] int ValorUnitario,
    [property: JsonPropertyName("quantity")] int Quantidade);

public sealed record PedidoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("characterId")] Guid FichaId,
    [property: JsonPropertyName("characterName")] string FichaNome,
    [property: JsonPropertyName("ownerName")] string DonoNome,
    [property: JsonPropertyName("itemName")] string NomeDoItem,
    [property: JsonPropertyName("cost")] int Custo,
    [property: JsonPropertyName("crafterKind")] string TipoDeArtesao,
    [property: JsonPropertyName("crafterNote")] string NotaDoArtesao,
    [property: JsonPropertyName("fee")] int Taxa,
    [property: JsonPropertyName("materials")] IReadOnlyList<MaterialUsadoResponse> Materiais,
    [property: JsonPropertyName("items")] JsonElement Itens,
    [property: JsonPropertyName("note")] string Nota,
    [property: JsonPropertyName("status")] string Status,
    [property: JsonPropertyName("decisionNote")] string NotaDaDecisao,
    [property: JsonPropertyName("createdAt")] DateTimeOffset CriadoEm,
    [property: JsonPropertyName("decidedAt")] DateTimeOffset? DecididoEm);
