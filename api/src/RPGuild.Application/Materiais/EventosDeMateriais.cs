using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Materiais;

/// <summary>
/// Porta para empurrar o MaterialsChanged e o CraftingRequestChanged no hub de campanha (SignalR, na Api).
/// </summary>
public interface IMateriaisTempoReal
{
    Task EstoqueMudouAsync(EstoqueMudouEvento evento, CancellationToken cancellationToken);

    Task PedidoMudouAsync(PedidoMudouEvento evento, CancellationToken cancellationToken);
}

/// <param name="Acao">Um dos <see cref="AcoesNoEstoque"/>.</param>
public sealed record EstoqueMudouEvento(Guid CampaignId, Guid? MaterialId, string Acao);

/// <param name="Acao">Um dos <see cref="AcoesNoPedido"/>.</param>
public sealed record PedidoMudouEvento(Guid CampaignId, Guid PedidoId, string Acao);

public static class AcoesNoEstoque
{
    public const string Criado = "created";
    public const string Alterado = "updated";
    public const string Excluido = "deleted";
    public const string Movido = "moved";
}

public static class AcoesNoPedido
{
    public const string Criado = "created";
    public const string Aprovado = "approved";
    public const string Recusado = "rejected";
    public const string Cancelado = "canceled";
}

/// <summary>
/// Ponto único de emissão dos eventos do estoque e dos pedidos de fabricação (só ids: o front busca de novo). Chame só
/// depois de gravar. Uma falha ao empurrar é registrada e não quebra a requisição.
/// </summary>
public sealed class EventosDeMateriais(IMateriaisTempoReal tempoReal, ILogger<EventosDeMateriais> logger)
{
    public async Task EstoqueAsync(Guid campanhaId, Guid? materialId, string acao, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.EstoqueMudouAsync(new EstoqueMudouEvento(campanhaId, materialId, acao), cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o MaterialsChanged {Acao} em tempo real", acao);
        }
    }

    public async Task PedidoAsync(Guid campanhaId, Guid pedidoId, string acao, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.PedidoMudouAsync(new PedidoMudouEvento(campanhaId, pedidoId, acao), cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o CraftingRequestChanged {Acao} em tempo real", acao);
        }
    }
}
