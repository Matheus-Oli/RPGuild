using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Veiculos;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o VehiclesChanged no <see cref="CampaignHub"/>, para o grupo da campanha (só ids: cada tela busca de novo).
/// Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubVeiculosTempoReal(IHubContext<CampaignHub> hub) : IVeiculosTempoReal
{
    public Task VeiculoMudouAsync(VeiculoMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampaignId)).SendAsync(CampaignHub.Eventos.VehiclesChanged, evento, cancellationToken);
}
