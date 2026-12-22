using System.Text.Json.Serialization;

namespace RPGuild.Application.MapasMentais;

/// <param name="PaiId">Null só na raiz.</param>
/// <param name="Ordem">A posição entre os irmãos (menor primeiro). Fracionada, para inserir no meio sem mexer nos outros.</param>
/// <param name="Lado">0 (esquerda) ou 1 (direita) da raiz. Só nos filhos dela.</param>
/// <param name="Nota">Texto livre, aberto ao clicar no selo do item.</param>
/// <param name="Link">http(s), ou o caminho de uma ficha ou documento no site.</param>
/// <param name="Cor">A chave da cor do nó (o front traduz para o tema claro e o escuro). Null: sem cor.</param>
public sealed record NoDoMapaMental(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("parentId")] string? PaiId,
    [property: JsonPropertyName("order")] double Ordem,
    [property: JsonPropertyName("text")] string Texto,
    [property: JsonPropertyName("side")] int? Lado = null,
    [property: JsonPropertyName("color")] string? Cor = null,
    [property: JsonPropertyName("note")] string? Nota = null,
    [property: JsonPropertyName("link")] string? Link = null,
    [property: JsonPropertyName("image")] ImagemDoMapaMental? Imagem = null);

/// <param name="Url">A publicUrl do upload de tipo "mindmap".</param>
/// <param name="Largura">O tamanho original, para a tela reservar o lugar antes de carregar.</param>
public sealed record ImagemDoMapaMental(
    [property: JsonPropertyName("url")] string Url,
    [property: JsonPropertyName("width")] int Largura,
    [property: JsonPropertyName("height")] int Altura);

public sealed record PontoDaLigacao(
    [property: JsonPropertyName("x")] double X,
    [property: JsonPropertyName("y")] double Y);

/// <summary>
/// Uma seta entre dois nós quaisquer.
/// </summary>
/// <param name="Curva1">O ponto de controle da curva, a partir do início.</param>
/// <param name="Curva2">O ponto de controle da curva, a partir do fim.</param>
public sealed record LigacaoDoMapaMental(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("from")] string De,
    [property: JsonPropertyName("to")] string Para,
    [property: JsonPropertyName("label")] string Rotulo,
    [property: JsonPropertyName("bidirectional")] bool NosDoisSentidos = false,
    [property: JsonPropertyName("delta1")] PontoDaLigacao? Curva1 = null,
    [property: JsonPropertyName("delta2")] PontoDaLigacao? Curva2 = null);

public sealed record CriarMapaMentalRequest([property: JsonPropertyName("name")] string? Nome);

/// <param name="Travado">Só o mestre muda.</param>
public sealed record EditarMapaMentalRequest(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("locked")] bool? Travado);

/// <summary>
/// O que mudou: os nós e as ligações novos ou alterados (inteiros) e os ids dos apagados. Apagar um nó apaga o ramo.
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

/// <param name="Ramos">Os textos dos primeiros filhos da raiz, para o cartão da lista.</param>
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
/// O que a mudança fez de verdade no mapa (o ramo apagado junto, o nó que perdeu o pai...). Vale a partir da versão anterior.
/// </summary>
public sealed record MudancaDoMapaMental(
    [property: JsonPropertyName("version")] long Versao,
    [property: JsonPropertyName("nodes")] IReadOnlyList<NoDoMapaMental> Nos,
    [property: JsonPropertyName("links")] IReadOnlyList<LigacaoDoMapaMental> Ligacoes,
    [property: JsonPropertyName("removed")] IReadOnlyList<string> Apagados);
