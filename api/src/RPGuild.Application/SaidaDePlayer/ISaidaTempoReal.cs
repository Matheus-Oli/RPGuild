namespace RPGuild.Application.SaidaDePlayer;

/// <summary>
/// Porta para o tempo real da saída de player no hub de campanha (SignalR, na Api).
/// Use pelo <see cref="EventosDaSaida"/>, que só chama depois de gravar e não deixa uma falha quebrar a requisição.
/// </summary>
public interface ISaidaTempoReal
{
    /// <summary>
    /// Para o grupo do mestre da campanha e para o jogador do pedido (todas as conexões dele, mesmo sem JoinCampaign).
    /// </summary>
    Task PedidoDeSaidaMudouAsync(Guid jogadorId, PedidoDeSaidaMudouEvento evento, CancellationToken cancellationToken);

    /// <summary>
    /// Tira as conexões do usuário dos grupos da campanha (o de todos, o do mestre e o da bandeja).
    /// </summary>
    Task TirarDosGruposAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);
}

/// <summary>
/// Só os ids e o que aconteceu: o front busca a lista (mestre) ou o detalhe da campanha (jogador) de novo.
/// </summary>
/// <param name="Tipo">Um dos <see cref="TiposDeMudancaDoPedido"/>.</param>
public sealed record PedidoDeSaidaMudouEvento(Guid CampaignId, Guid RequestId, string Tipo);

public static class TiposDeMudancaDoPedido
{
    public const string Criado = "criado";
    public const string Cancelado = "cancelado";
    public const string Recusado = "recusado";
    public const string Aprovado = "aprovado";
}
