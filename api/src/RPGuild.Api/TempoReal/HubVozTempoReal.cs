using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Voz;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra os eventos da chamada de voz pelo <see cref="NotificationHub"/>: o CallChanged para todos os membros da
/// campanha; o CallSignal e o CallEnded só para a conexão que está na chamada.
/// </summary>
public sealed class HubVozTempoReal(IHubContext<NotificationHub> hub) : IVozTempoReal
{
    public Task MudouAsync(IReadOnlyCollection<Guid> para, ChamadaResponse chamada, CancellationToken cancellationToken) =>
        hub.Clients.Users([.. para.Select(id => id.ToString())]).SendAsync(NotificationHub.Eventos.CallChanged, chamada, cancellationToken);

    public Task ForaAsync(IReadOnlyList<string> connectionIds, ForaDaChamadaEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Clients(connectionIds).SendAsync(NotificationHub.Eventos.CallEnded, evento, cancellationToken);

    public Task SinalAsync(string connectionId, SinalDaChamadaEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Client(connectionId).SendAsync(NotificationHub.Eventos.CallSignal, evento, cancellationToken);
}
