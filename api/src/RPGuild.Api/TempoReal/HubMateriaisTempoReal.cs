using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Materiais;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o MaterialsChanged e o CraftingRequestChanged no <see cref="CampaignHub"/>, para o grupo da campanha (só ids:
/// cada tela busca de novo, já filtrado para quem está vendo). Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubMateriaisTempoReal(IHubContext<CampaignHub> hub) : IMateriaisTempoReal
{
    public Task EstoqueMudouAsync(EstoqueMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampaignId)).SendAsync(CampaignHub.Eventos.MaterialsChanged, evento, cancellationToken);

    public Task PedidoMudouAsync(PedidoMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampaignId)).SendAsync(CampaignHub.Eventos.CraftingRequestChanged, evento, cancellationToken);
}
