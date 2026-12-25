using System.Text.Json.Serialization;

namespace RPGuild.Application.Taberna;

public sealed record CampanhaEmComumResponse(Guid Id, string Nome);

/// <summary>
/// Como está a amizade entre quem vê o perfil e o dono dele.
/// </summary>
public static class SituacaoDaAmizade
{
    /// <summary>O próprio perfil.</summary>
    public const string Eu = "self";

    /// <summary>Sem amizade nem pedido pendente (um pedido recusado também cai aqui: dá para pedir de novo).</summary>
    public const string Nenhuma = "none";

    public const string Amigos = "friends";

    public const string PedidoEnviado = "request_sent";

    public const string PedidoRecebido = "request_received";
}

/// <param name="Status">Um dos valores de <see cref="SituacaoDaAmizade"/>.</param>
/// <param name="PedidoDeAmizadeId">O pedido pendente (para aceitar, recusar ou cancelar), ou null.</param>
/// <param name="AmigosDesde">Quando o pedido foi aceito, se são amigos.</param>
/// <param name="Apelido">O que quem vê deu ao amigo, ou null.</param>
public sealed record AmizadeComUsuarioResponse(
    string Status,
    [property: JsonPropertyName("requestId")] Guid? PedidoDeAmizadeId,
    DateTimeOffset? AmigosDesde,
    [property: JsonPropertyName("alias")] string? Apelido = null);

/// <summary>
/// Perfil de outro usuário (<c>GET /api/users/{nick}</c>). Nunca leva e-mail.
/// </summary>
/// <param name="CorDoDado">O dado que a pessoa usa, ou null (o padrão do front).</param>
/// <param name="CorDaBandeja">A bandeja que a pessoa usa, ou null (a padrão do front).</param>
/// <param name="CampanhasEmComum">As campanhas que quem vê e o dono do perfil dividem.</param>
/// <param name="NaOficina">Quantas criações públicas a pessoa tem na oficina.</param>
public sealed record PerfilDeUsuarioResponse(
    Guid UserId,
    string Nome,
    string Nick,
    string? AvatarUrl,
    DateTimeOffset NoRpguildDesde,
    string? Bio,
    string? CostumaJogarComo,
    IReadOnlyList<string> SistemasFavoritos,
    string? CorDoDado,
    string? CorDaBandeja,
    IReadOnlyList<CampanhaEmComumResponse> CampanhasEmComum,
    AmizadeComUsuarioResponse Amizade,
    [property: JsonPropertyName("workshopCount")] int NaOficina);
