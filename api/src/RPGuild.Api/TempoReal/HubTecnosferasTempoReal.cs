using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Tecnosferas;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o TechnospheresChanged no <see cref="CampaignHub"/>, para o grupo da campanha (só ids: cada tela busca de
/// novo). Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubTecnosferasTempoReal(IHubContext<CampaignHub> hub) : ITecnosferasTempoReal
{
    public Task BauMudouAsync(BauMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampaignId)).SendAsync(CampaignHub.Eventos.TechnospheresChanged, evento, cancellationToken);
}
