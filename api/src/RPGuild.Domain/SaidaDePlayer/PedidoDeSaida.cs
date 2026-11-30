namespace RPGuild.Domain.SaidaDePlayer;

public enum StatusDoPedidoDeSaida
{
    Pendente,
    Aprovada,
    Recusada,
    Cancelada,
}

/// <summary>
/// Pedido do jogador para sair da campanha. Enquanto está pendente, o jogador continua na campanha normalmente. Só
/// pendente pode ser cancelado (pelo jogador), recusado (pelo mestre) ou aprovado (na remoção feita pelo mestre); depois
/// disso a linha fica como histórico, e o jogador pode pedir de novo.
/// </summary>
public sealed class PedidoDeSaida
{
    private PedidoDeSaida()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public Guid UserId { get; private set; }

    public string? Mensagem { get; private set; }

    public StatusDoPedidoDeSaida Status { get; private set; }

    public string? MotivoRecusa { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? RespondedAt { get; private set; }

    public bool EstaPendente => Status == StatusDoPedidoDeSaida.Pendente;

    public static PedidoDeSaida Criar(Guid campanhaId, Guid jogadorId, string? mensagem, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        UserId = jogadorId,
        Mensagem = mensagem,
        Status = StatusDoPedidoDeSaida.Pendente,
        CreatedAt = agora,
    };

    public void Cancelar(DateTimeOffset agora) => Mudar(StatusDoPedidoDeSaida.Cancelada, agora);

    public void Recusar(string? motivo, DateTimeOffset agora)
    {
        Mudar(StatusDoPedidoDeSaida.Recusada, agora);
        MotivoRecusa = motivo;
    }

    public void Aprovar(DateTimeOffset agora) => Mudar(StatusDoPedidoDeSaida.Aprovada, agora);

    private void Mudar(StatusDoPedidoDeSaida status, DateTimeOffset agora)
    {
        if (!EstaPendente)
        {
            throw new InvalidOperationException("Só um pedido de saída pendente pode ser cancelado, recusado ou aprovado.");
        }

        Status = status;
        RespondedAt = agora;
    }
}
