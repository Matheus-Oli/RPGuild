using System.Text.Json;
using System.Text.Json.Serialization;
using RPGuild.Application.Oficina;

namespace RPGuild.Application.Moderacao;

public sealed record DenunciarRequest(
    [property: JsonPropertyName("reason")] string? Motivo,
    [property: JsonPropertyName("text")] string? Texto);

/// <param name="Acao">ignore, warn ou remove.</param>
/// <param name="Motivo">O que o autor vai ler. Só vale (e é obrigatório) em warn e remove, como o comentário.</param>
public sealed record DecidirRequest(
    [property: JsonPropertyName("action")] string? Acao,
    [property: JsonPropertyName("reason")] string? Motivo,
    [property: JsonPropertyName("comment")] string? Comentario);

public sealed record ContestarRequest([property: JsonPropertyName("text")] string? Texto);

public sealed record ResponderContestacaoRequest(
    [property: JsonPropertyName("accepted")] bool? Aceita,
    [property: JsonPropertyName("comment")] string? Comentario);

public sealed record EmailDaDecisaoResponse(
    [property: JsonPropertyName("subject")] string Assunto,
    [property: JsonPropertyName("text")] string Texto);

/// <param name="Quem">Só o administrador vê.</param>
public sealed record DenunciaResponse(
    [property: JsonPropertyName("reason")] string Motivo,
    [property: JsonPropertyName("text")] string? Texto,
    [property: JsonPropertyName("reporter")] AutorDoItemResponse Quem,
    [property: JsonPropertyName("createdAt")] DateTimeOffset CriadaEm);

/// <summary>
/// Uma criação com denúncias abertas.
/// </summary>
public sealed record CriacaoDenunciadaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("system")] string Sistema,
    [property: JsonPropertyName("type")] string Tipo,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("public")] bool Publica,
    [property: JsonPropertyName("author")] AutorDoItemResponse Autor,
    [property: JsonPropertyName("reports")] IReadOnlyList<DenunciaResponse> Denuncias);

/// <param name="Aceita">Null: esperando a resposta.</param>
public sealed record ContestacaoResponse(
    [property: JsonPropertyName("text")] string Texto,
    [property: JsonPropertyName("createdAt")] DateTimeOffset CriadaEm,
    [property: JsonPropertyName("accepted")] bool? Aceita,
    [property: JsonPropertyName("answer")] string? Resposta,
    [property: JsonPropertyName("answeredAt")] DateTimeOffset? RespondidaEm);

/// <param name="Dados">A criação como estava na hora da decisão.</param>
/// <param name="Autor">Null se a conta não existe mais.</param>
/// <param name="Contestacao">Null: o autor não contestou.</param>
public sealed record DecisaoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("system")] string Sistema,
    [property: JsonPropertyName("type")] string Tipo,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("action")] string Acao,
    [property: JsonPropertyName("reason")] string? Motivo,
    [property: JsonPropertyName("comment")] string? Comentario,
    [property: JsonPropertyName("author")] AutorDoItemResponse? Autor,
    [property: JsonPropertyName("createdAt")] DateTimeOffset CriadaEm,
    [property: JsonPropertyName("appeal")] ContestacaoResponse? Contestacao);

public sealed record PaginaDeDecisoesResponse(
    [property: JsonPropertyName("items")] IReadOnlyList<DecisaoResponse> Itens,
    [property: JsonPropertyName("hasMore")] bool TemMais);

public sealed record AcaoDoHistoricoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("type")] string Tipo,
    [property: JsonPropertyName("target")] string Alvo,
    [property: JsonPropertyName("targetNick")] string? AlvoNick,
    [property: JsonPropertyName("reason")] string? Motivo,
    [property: JsonPropertyName("comment")] string? Comentario,
    [property: JsonPropertyName("createdAt")] DateTimeOffset CriadaEm);

public sealed record PaginaDoHistoricoResponse(
    [property: JsonPropertyName("items")] IReadOnlyList<AcaoDoHistoricoResponse> Itens,
    [property: JsonPropertyName("hasMore")] bool TemMais);
