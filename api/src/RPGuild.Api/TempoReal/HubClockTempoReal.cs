using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Clocks;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o ClockChanged no <see cref="CampaignHub"/>: para o grupo da campanha ou só para o grupo do mestre.
/// Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubClockTempoReal(IHubContext<CampaignHub> hub) : IClockTempoReal
{
    public Task ParaOGrupoAsync(ClockMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampaignId)).SendAsync(CampaignHub.Eventos.ClockChanged, evento, cancellationToken);

    public Task ParaOMestreAsync(ClockMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Mestre(evento.CampaignId)).SendAsync(CampaignHub.Eventos.ClockChanged, evento, cancellationToken);
}
