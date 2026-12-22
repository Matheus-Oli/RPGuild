using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.MapasMentais;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o MindMapChanged no <see cref="CampaignHub"/>, para o grupo da campanha.
/// </summary>
public sealed class HubMapasMentaisTempoReal(IHubContext<CampaignHub> hub) : IMapasMentaisTempoReal
{
    public Task MapaMudouAsync(MapaMentalMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampanhaId)).SendAsync(CampaignHub.Eventos.MindMapChanged, evento, cancellationToken);
}
