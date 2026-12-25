using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Homebrew;

/// <summary>
/// Porta para empurrar o HomebrewChanged no hub de campanha (SignalR, na Api).
/// </summary>
public interface IHomebrewTempoReal
{
    /// <param name="soOMestre">A criação está escondida: os jogadores não ficam sabendo.</param>
    Task HomebrewMudouAsync(HomebrewMudouEvento evento, bool soOMestre, CancellationToken cancellationToken);
}

/// <param name="Acao">"created", "updated" ou "deleted".</param>
public sealed record HomebrewMudouEvento(Guid CampaignId, Guid HomebrewId, string Acao);

/// <summary>
/// Ponto único de emissão do evento (só ids: o front busca de novo). Chame só depois de gravar. Uma falha ao empurrar é
/// registrada e não quebra a requisição.
/// </summary>
public sealed class EventosDoHomebrew(IHomebrewTempoReal tempoReal, ILogger<EventosDoHomebrew> logger)
{
    public async Task MudouAsync(Guid campanhaId, Guid id, string acao, bool soOMestre, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.HomebrewMudouAsync(new HomebrewMudouEvento(campanhaId, id, acao), soOMestre, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o HomebrewChanged {Acao} em tempo real", acao);
        }
    }
}
