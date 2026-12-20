using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Tecnosferas;

/// <summary>
/// Porta para empurrar o TechnospheresChanged no hub de campanha (SignalR, na Api).
/// </summary>
public interface ITecnosferasTempoReal
{
    Task BauMudouAsync(BauMudouEvento evento, CancellationToken cancellationToken);
}

/// <param name="Acao">Um dos <see cref="AcoesNoBau"/>.</param>
public sealed record BauMudouEvento(Guid CampaignId, Guid? EsferaId, string Acao);

public static class AcoesNoBau
{
    public const string Criada = "created";
    public const string Alterada = "updated";
    public const string Excluida = "deleted";
    public const string Movida = "moved";
}

/// <summary>
/// Ponto único de emissão do evento do baú (só ids: o front busca de novo). Chame só depois de gravar. Uma falha ao
/// empurrar é registrada e não quebra a requisição.
/// </summary>
public sealed class EventosDeTecnosferas(ITecnosferasTempoReal tempoReal, ILogger<EventosDeTecnosferas> logger)
{
    public async Task BauAsync(Guid campanhaId, Guid? esferaId, string acao, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.BauMudouAsync(new BauMudouEvento(campanhaId, esferaId, acao), cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o TechnospheresChanged {Acao} em tempo real", acao);
        }
    }
}
