using System.Text.Json;
using Microsoft.Extensions.Logging;
using RPGuild.Domain.Fichas;

namespace RPGuild.Application.Fichas;

/// <summary>
/// Ponto único de emissão dos eventos de ficha em tempo real. Chame só depois de gravar no banco.
/// Só o dono e o mestre recebem: os outros jogadores nunca, mesmo com a campanha aberta.
/// Uma falha ao empurrar é registrada (só o nome do evento) e não quebra a requisição.
/// </summary>
public sealed class EventosDaFicha(IFichaTempoReal tempoReal, ILogger<EventosDaFicha> logger)
{
    public Task FichaAtualizadaAsync(Ficha ficha, Guid mestreId, JsonElement patch, CancellationToken cancellationToken) =>
        EmpurrarAsync(
            "ficha atualizada",
            () => tempoReal.FichaAtualizadaAsync(
                Destinatarios(ficha, mestreId),
                new FichaAtualizadaEvento(ficha.Id, ficha.CampaignId, patch, ficha.UpdatedAt),
                cancellationToken));

    public Task FichaExcluidaAsync(Ficha ficha, Guid mestreId, CancellationToken cancellationToken) =>
        EmpurrarAsync(
            "ficha excluída",
            () => tempoReal.FichaExcluidaAsync(
                Destinatarios(ficha, mestreId), new FichaExcluidaEvento(ficha.Id, ficha.CampaignId), cancellationToken));

    /// <summary>
    /// Ficha excluída na remoção do jogador: só o mestre recebe (o dono já saiu da campanha).
    /// </summary>
    public Task FichaExcluidaNaSaidaAsync(Ficha ficha, Guid mestreId, CancellationToken cancellationToken) =>
        EmpurrarAsync(
            "ficha excluída",
            () => tempoReal.FichaExcluidaAsync([mestreId], new FichaExcluidaEvento(ficha.Id, ficha.CampaignId), cancellationToken));

    /// <summary>
    /// Um personagem pronto foi ligado, desligado, escolhido, devolvido ou excluído.
    /// </summary>
    public Task ProntasMudaramAsync(Ficha ficha, CancellationToken cancellationToken) =>
        EmpurrarAsync(
            "personagens prontos",
            () => tempoReal.ProntasMudaramAsync(new ProntasMudaramEvento(ficha.Id, ficha.CampaignId), cancellationToken));

    // Na ficha de NPC o dono é o mestre: um destinatário só.
    private static Guid[] Destinatarios(Ficha ficha, Guid mestreId) => [.. new[] { ficha.OwnerId, mestreId }.Distinct()];

    private async Task EmpurrarAsync(string evento, Func<Task> empurrar)
    {
        try
        {
            await empurrar();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o evento de ficha {Evento} em tempo real", evento);
        }
    }
}
