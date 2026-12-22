using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;

namespace RPGuild.Application.MapasMentais;

/// <summary>
/// Porta para empurrar o MindMapChanged no hub de campanha (SignalR, na Api).
/// </summary>
public interface IMapasMentaisTempoReal
{
    Task MapaMudouAsync(MapaMentalMudouEvento evento, CancellationToken cancellationToken);
}

/// <param name="Acao">"created", "updated" (nome ou trava), "deleted", "content" ou "comments".</param>
/// <param name="Mudanca">Só no "content": o que mudou, para as telas abertas aplicarem sem buscar de novo.</param>
public sealed record MapaMentalMudouEvento(
    [property: JsonPropertyName("campaignId")] Guid CampanhaId,
    [property: JsonPropertyName("mindMapId")] Guid MapaId,
    [property: JsonPropertyName("action")] string Acao,
    [property: JsonPropertyName("change")] MudancaDoMapaMental? Mudanca);

/// <summary>
/// Ponto único de emissão do evento. Chame só depois de gravar. Uma falha ao empurrar é registrada e não quebra a
/// requisição (a tela percebe a versão pulada e busca o mapa de novo).
/// </summary>
public sealed class EventosDosMapasMentais(IMapasMentaisTempoReal tempoReal, ILogger<EventosDosMapasMentais> logger)
{
    public async Task MudouAsync(
        Guid campanhaId, Guid mapaId, string acao, MudancaDoMapaMental? mudanca, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.MapaMudouAsync(new MapaMentalMudouEvento(campanhaId, mapaId, acao, mudanca), cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o MindMapChanged {Acao} em tempo real", acao);
        }
    }
}
