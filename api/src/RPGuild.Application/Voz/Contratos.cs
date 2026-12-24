using System.Text.Json.Serialization;

namespace RPGuild.Application.Voz;

/// <param name="PeerId">Identifica a aba da pessoa na chamada; é por ele que os navegadores se conectam.</param>
/// <param name="SemSom">Desligou o fone: não ouve ninguém.</param>
public sealed record ParticipanteDaChamada(
    [property: JsonPropertyName("userId")] Guid UserId,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("nick")] string Nick,
    [property: JsonPropertyName("avatarUrl")] string? AvatarUrl,
    [property: JsonPropertyName("peerId")] string PeerId,
    [property: JsonPropertyName("muted")] bool Mudo,
    [property: JsonPropertyName("deafened")] bool SemSom,
    [property: JsonPropertyName("joinedAt")] DateTimeOffset EntrouEm);

/// <summary>
/// A chamada de voz de uma campanha (também o payload do CallChanged). Sem ninguém, a lista vem vazia.
/// </summary>
public sealed record ChamadaResponse(
    [property: JsonPropertyName("campaignId")] Guid CampanhaId,
    [property: JsonPropertyName("participants")] IReadOnlyList<ParticipanteDaChamada> Participantes);

/// <summary>
/// Um servidor que ajuda os navegadores a se acharem, no formato do <c>RTCIceServer</c>.
/// </summary>
public sealed record ServidorDeVoz(
    [property: JsonPropertyName("urls")] IReadOnlyList<string> Urls,
    [property: JsonPropertyName("username"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Usuario = null,
    [property: JsonPropertyName("credential"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Senha = null);

/// <summary>
/// A resposta do JoinCall.
/// </summary>
/// <param name="Erro">Null se entrou; senão, um dos <see cref="ErrosDaEntrada"/>.</param>
public sealed record EntradaNaChamadaResponse(
    [property: JsonPropertyName("error")] string? Erro,
    [property: JsonPropertyName("participants")] IReadOnlyList<ParticipanteDaChamada> Participantes,
    [property: JsonPropertyName("iceServers")] IReadOnlyList<ServidorDeVoz> Servidores);

public static class ErrosDaEntrada
{
    public const string NaoEncontrada = "not_found";
    public const string Cheia = "full";
    public const string EmOutraAba = "moved";
    public const string Invalida = "invalid";
}

/// <summary>
/// Um recado de um navegador para outro da mesma chamada, para montar a conexão direta. A API não lê o conteúdo.
/// </summary>
public sealed record SinalDaChamadaEvento(
    [property: JsonPropertyName("campaignId")] Guid CampanhaId,
    [property: JsonPropertyName("from")] string De,
    [property: JsonPropertyName("data")] string Dados);

/// <param name="Motivo">moved (entrou por outra aba), removed (saiu da campanha) ou closed (campanha excluída).</param>
public sealed record ForaDaChamadaEvento(
    [property: JsonPropertyName("campaignId")] Guid CampanhaId, [property: JsonPropertyName("reason")] string Motivo)
{
    public const string OutraAba = "moved";
    public const string Removido = "removed";
    public const string Encerrada = "closed";
}
