using System.Text.Json.Serialization;

namespace RPGuild.Application.MapasMentais;

/// <summary>
/// O que cada item do quadro é.
/// </summary>
public static class TiposDeNo
{
    public const string Card = "card";
    public const string Texto = "text";
    public const string Forma = "shape";
    public const string Desenho = "drawing";
    public const string Moldura = "frame";

    /// <summary>
    /// Um balão de comentário solto no quadro: a conversa são os comentários dele.
    /// </summary>
    public const string Comentario = "comment";

    public static readonly IReadOnlySet<string> Todos = new HashSet<string> { Card, Texto, Forma, Desenho, Moldura, Comentario };
}

/// <param name="Tipo">Um dos <see cref="TiposDeNo"/>.</param>
/// <param name="X">O canto de cima à esquerda, no espaço do quadro.</param>
/// <param name="Ordem">Quem fica por cima (o maior). Fracionada, para inserir no meio sem mexer nos outros.</param>
/// <param name="Largura">Null: do tamanho do texto.</param>
/// <param name="Altura">A menor altura: o item cresce se o texto precisar. Null: do tamanho do texto.</param>
/// <param name="Cor">A chave da cor do item (o front traduz para o tema claro e o escuro). Null: sem cor.</param>
/// <param name="Nota">Texto livre, aberto ao clicar no selo do item.</param>
/// <param name="Link">http(s), ou o caminho de uma ficha ou documento no site.</param>
/// <param name="Forma">Só no tipo "shape": a chave do desenho (o front conhece as formas).</param>
/// <param name="Tamanho">Da letra no "text" e do traço no "drawing", de 0 a 3.</param>
/// <param name="Pontos">Só no "drawing": "x y x y ...", dentro da largura e da altura do item.</param>
public sealed record NoDoMapaMental(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("type")] string Tipo,
    [property: JsonPropertyName("x")] double X,
    [property: JsonPropertyName("y")] double Y,
    [property: JsonPropertyName("order")] double Ordem,
    [property: JsonPropertyName("text")] string Texto,
    [property: JsonPropertyName("width")] double? Largura = null,
    [property: JsonPropertyName("height")] double? Altura = null,
    [property: JsonPropertyName("color")] string? Cor = null,
    [property: JsonPropertyName("note")] string? Nota = null,
    [property: JsonPropertyName("link")] string? Link = null,
    [property: JsonPropertyName("image")] ImagemDoMapaMental? Imagem = null,
    [property: JsonPropertyName("shape")] string? Forma = null,
    [property: JsonPropertyName("size")] int? Tamanho = null,
    [property: JsonPropertyName("points")] string? Pontos = null);

/// <param name="Url">A publicUrl do upload de tipo "mindmap".</param>
/// <param name="Largura">O tamanho original, para a tela reservar o lugar antes de carregar.</param>
public sealed record ImagemDoMapaMental(
    [property: JsonPropertyName("url")] string Url,
    [property: JsonPropertyName("width")] int Largura,
    [property: JsonPropertyName("height")] int Altura);

/// <summary>
/// Uma linha entre dois itens quaisquer, com a seta no fim (ou nas duas pontas, ou em nenhuma).
/// </summary>
public sealed record LigacaoDoMapaMental(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("from")] string De,
    [property: JsonPropertyName("to")] string Para,
    [property: JsonPropertyName("label")] string Rotulo,
    [property: JsonPropertyName("bidirectional")] bool NosDoisSentidos = false,
    [property: JsonPropertyName("plain")] bool SemSeta = false,
    [property: JsonPropertyName("color")] string? Cor = null);

public sealed record CriarMapaMentalRequest([property: JsonPropertyName("name")] string? Nome);

/// <param name="Travado">Só o mestre muda.</param>
public sealed record EditarMapaMentalRequest(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("locked")] bool? Travado);

/// <summary>
/// O que mudou: os nós e as ligações novos ou alterados (inteiros) e os ids dos apagados. Apagar um nó apaga as ligações dele.
/// </summary>
public sealed record MudarMapaMentalRequest(
    [property: JsonPropertyName("nodes")] IReadOnlyList<NoDoMapaMental>? Nos,
    [property: JsonPropertyName("links")] IReadOnlyList<LigacaoDoMapaMental>? Ligacoes,
    [property: JsonPropertyName("removed")] IReadOnlyList<string>? Apagados);

/// <param name="MudadoEm">Quando o mapa tinha ficado assim, e por quem.</param>
public sealed record VersaoNaListaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("changedAt")] DateTimeOffset MudadoEm,
    [property: JsonPropertyName("authorName")] string? AutorNome,
    [property: JsonPropertyName("nodeCount")] int QuantosNos);

public sealed record VersaoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("nodes")] IReadOnlyList<NoDoMapaMental> Nos,
    [property: JsonPropertyName("links")] IReadOnlyList<LigacaoDoMapaMental> Ligacoes);

public sealed record ComentarRequest(
    [property: JsonPropertyName("nodeId")] string? NoId,
    [property: JsonPropertyName("text")] string? Texto);

/// <param name="UserId">Null se o autor excluiu a conta.</param>
public sealed record ComentarioResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("nodeId")] string NoId,
    [property: JsonPropertyName("userId")] Guid? UserId,
    [property: JsonPropertyName("authorName")] string AutorNome,
    [property: JsonPropertyName("text")] string Texto,
    [property: JsonPropertyName("createdAt")] DateTimeOffset CriadoEm);

/// <param name="Ramos">Os textos dos primeiros itens, para o cartão da lista.</param>
public sealed record MapaMentalNaListaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("locked")] bool Travado,
    [property: JsonPropertyName("nodeCount")] int QuantosNos,
    [property: JsonPropertyName("branches")] IReadOnlyList<string> Ramos,
    [property: JsonPropertyName("updatedAt")] DateTimeOffset AtualizadoEm);

public sealed record MapaMentalResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("campaignId")] Guid CampanhaId,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("locked")] bool Travado,
    [property: JsonPropertyName("version")] long Versao,
    [property: JsonPropertyName("nodes")] IReadOnlyList<NoDoMapaMental> Nos,
    [property: JsonPropertyName("links")] IReadOnlyList<LigacaoDoMapaMental> Ligacoes);

/// <summary>
/// O que a mudança fez de verdade no mapa (a ligação apagada junto com o item...). Vale a partir da versão anterior.
/// </summary>
public sealed record MudancaDoMapaMental(
    [property: JsonPropertyName("version")] long Versao,
    [property: JsonPropertyName("nodes")] IReadOnlyList<NoDoMapaMental> Nos,
    [property: JsonPropertyName("links")] IReadOnlyList<LigacaoDoMapaMental> Ligacoes,
    [property: JsonPropertyName("removed")] IReadOnlyList<string> Apagados);
