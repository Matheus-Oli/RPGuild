using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Voz;

/// <summary>
/// Porta para empurrar os eventos da chamada de voz (SignalR, na Api).
/// </summary>
public interface IVozTempoReal
{
    Task MudouAsync(IReadOnlyCollection<Guid> para, ChamadaResponse chamada, CancellationToken cancellationToken);

    Task ForaAsync(IReadOnlyList<string> connectionIds, ForaDaChamadaEvento evento, CancellationToken cancellationToken);

    Task SinalAsync(string connectionId, SinalDaChamadaEvento evento, CancellationToken cancellationToken);
}

/// <summary>
/// Ponto único de emissão. Uma falha ao empurrar é registrada e não quebra quem chamou.
/// </summary>
public sealed class EventosDaChamada(IVozTempoReal tempoReal, ILogger<EventosDaChamada> logger)
{
    public Task MudouAsync(IReadOnlyCollection<Guid> para, ChamadaResponse chamada, CancellationToken cancellationToken) =>
        EmpurrarAsync("chamada mudou", () => tempoReal.MudouAsync(para, chamada, cancellationToken));

    public Task ForaAsync(IReadOnlyList<string> connectionIds, Guid campanhaId, string motivo, CancellationToken cancellationToken) =>
        connectionIds.Count == 0
            ? Task.CompletedTask
            : EmpurrarAsync("fora da chamada", () => tempoReal.ForaAsync(connectionIds, new(campanhaId, motivo), cancellationToken));

    public Task SinalAsync(string connectionId, SinalDaChamadaEvento evento, CancellationToken cancellationToken) =>
        EmpurrarAsync("sinal da chamada", () => tempoReal.SinalAsync(connectionId, evento, cancellationToken));

    private async Task EmpurrarAsync(string evento, Func<Task> empurrar)
    {
        try
        {
            await empurrar();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar em tempo real: {Evento}", evento);
        }
    }
}
