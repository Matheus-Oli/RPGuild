using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Sessoes;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o SessionChanged para o grupo da campanha no <see cref="CampaignHub"/>. Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubSessaoTempoReal(IHubContext<CampaignHub> hub) : ISessaoTempoReal
{
    public Task SessaoMudouAsync(SessaoMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampaignId)).SendAsync(CampaignHub.Eventos.SessionChanged, evento, cancellationToken);
}
