using Microsoft.Extensions.Logging;

namespace RPGuild.Application.ItensDaCampanha;

/// <summary>
/// Porta para empurrar o CampaignItemsChanged no hub de campanha (SignalR, na Api).
/// </summary>
public interface IItensDaCampanhaTempoReal
{
    Task ItensMudaramAsync(ItensDaCampanhaMudaramEvento evento, CancellationToken cancellationToken);
}

/// <param name="Acao">"created", "updated" ou "deleted".</param>
public sealed record ItensDaCampanhaMudaramEvento(Guid CampaignId, Guid ItemId, string Acao);

/// <summary>
/// Ponto único de emissão do evento (só ids: o front busca de novo). Chame só depois de gravar. Uma falha ao empurrar é
/// registrada e não quebra a requisição.
/// </summary>
public sealed class EventosDosItensDaCampanha(IItensDaCampanhaTempoReal tempoReal, ILogger<EventosDosItensDaCampanha> logger)
{
    public async Task MudouAsync(Guid campanhaId, Guid itemId, string acao, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.ItensMudaramAsync(new ItensDaCampanhaMudaramEvento(campanhaId, itemId, acao), cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o CampaignItemsChanged {Acao} em tempo real", acao);
        }
    }
}
