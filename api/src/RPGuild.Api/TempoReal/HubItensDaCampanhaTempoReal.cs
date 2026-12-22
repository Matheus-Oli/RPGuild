using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.ItensDaCampanha;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o CampaignItemsChanged no <see cref="CampaignHub"/>, para o grupo da campanha (só ids: cada tela busca de novo).
/// </summary>
public sealed class HubItensDaCampanhaTempoReal(IHubContext<CampaignHub> hub) : IItensDaCampanhaTempoReal
{
    public Task ItensMudaramAsync(ItensDaCampanhaMudaramEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampaignId)).SendAsync(CampaignHub.Eventos.CampaignItemsChanged, evento, cancellationToken);
}
