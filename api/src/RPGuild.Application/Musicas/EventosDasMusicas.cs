using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Musicas;

/// <summary>
/// Porta para empurrar o MusicChanged no hub de campanha (SignalR, na Api).
/// </summary>
public interface IMusicaTempoReal
{
    Task MudouAsync(MusicaMudouEvento evento, CancellationToken cancellationToken);
}

/// <param name="Tocador">O estado novo inteiro, para todos trocarem de música sem buscar de novo.</param>
/// <param name="ListaMudou">A lista de músicas mudou: a tela do mestre busca de novo.</param>
public sealed record MusicaMudouEvento(
    [property: JsonPropertyName("campaignId")] Guid CampaignId,
    [property: JsonPropertyName("player")] TocadorResponse Tocador,
    [property: JsonPropertyName("tracksChanged")] bool ListaMudou);

/// <summary>
/// Ponto único de emissão do MusicChanged. Chame só depois de gravar. Uma falha ao empurrar é registrada e não quebra a
/// requisição.
/// </summary>
public sealed class EventosDasMusicas(IMusicaTempoReal tempoReal, ILogger<EventosDasMusicas> logger)
{
    public async Task MudouAsync(Guid campanhaId, TocadorResponse tocador, bool listaMudou, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.MudouAsync(new MusicaMudouEvento(campanhaId, tocador, listaMudou), cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o MusicChanged em tempo real");
        }
    }
}
