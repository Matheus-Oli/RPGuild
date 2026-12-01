using Microsoft.Extensions.Logging;
using RPGuild.Domain.SaidaDePlayer;

namespace RPGuild.Application.SaidaDePlayer;

/// <summary>
/// Ponto único do tempo real da saída de player. Chame só depois de gravar no banco.
/// Uma falha ao empurrar é registrada (só o nome do evento, sem dados pessoais) e não quebra a requisição.
/// </summary>
public sealed class EventosDaSaida(ISaidaTempoReal tempoReal, ILogger<EventosDaSaida> logger)
{
    public Task PedidoMudouAsync(PedidoDeSaida pedido, string tipo, CancellationToken cancellationToken) =>
        EmpurrarAsync(
            "pedido de saída mudou",
            () => tempoReal.PedidoDeSaidaMudouAsync(pedido.UserId, new PedidoDeSaidaMudouEvento(pedido.CampaignId, pedido.Id, tipo), cancellationToken));

    public Task TirarDosGruposAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        EmpurrarAsync("conexões fora dos grupos", () => tempoReal.TirarDosGruposAsync(campanhaId, userId, cancellationToken));

    private async Task EmpurrarAsync(string evento, Func<Task> empurrar)
    {
        try
        {
            await empurrar();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha no tempo real da saída de player: {Evento}", evento);
        }
    }
}
