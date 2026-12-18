using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Clocks;

/// <summary>
/// Porta para empurrar o ClockChanged no hub de campanha (SignalR, na Api). Use pelo <see cref="EventosDosClocks"/>,
/// que só chama depois de gravar e não deixa uma falha quebrar a requisição.
/// </summary>
public interface IClockTempoReal
{
    /// <summary>
    /// Para o grupo da campanha (todos com ela aberta).
    /// </summary>
    Task ParaOGrupoAsync(ClockMudouEvento evento, CancellationToken cancellationToken);

    /// <summary>
    /// Só para o grupo do mestre.
    /// </summary>
    Task ParaOMestreAsync(ClockMudouEvento evento, CancellationToken cancellationToken);
}

/// <summary>
/// Só os ids e o que aconteceu: o front busca os Clocks de novo, já filtrados para quem está vendo.
/// </summary>
/// <param name="ClockId">Null quando a ação é "reordered" (vale para todos).</param>
/// <param name="Acao">Um dos <see cref="AcoesNoClock"/>.</param>
public sealed record ClockMudouEvento(Guid CampaignId, Guid? ClockId, string Acao);

public static class AcoesNoClock
{
    public const string Criado = "created";
    public const string Alterado = "updated";
    public const string Avancado = "advanced";
    public const string Excluido = "deleted";
    public const string Reordenado = "reordered";
}

/// <summary>
/// Ponto único de emissão do ClockChanged. Chame só depois de gravar no banco. Clock visível antes ou depois da ação:
/// o grupo da campanha (assim o jogador também tira da tela o Clock que acabou de ser escondido); escondido antes e
/// depois: só o mestre. Uma falha ao empurrar é registrada e não quebra a requisição.
/// </summary>
public sealed class EventosDosClocks(IClockTempoReal tempoReal, ILogger<EventosDosClocks> logger)
{
    public async Task MudouAsync(
        Guid campanhaId, Guid? clockId, string acao, bool visivel, CancellationToken cancellationToken)
    {
        var evento = new ClockMudouEvento(campanhaId, clockId, acao);
        try
        {
            await (visivel
                ? tempoReal.ParaOGrupoAsync(evento, cancellationToken)
                : tempoReal.ParaOMestreAsync(evento, cancellationToken));
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o ClockChanged {Acao} em tempo real", acao);
        }
    }
}
