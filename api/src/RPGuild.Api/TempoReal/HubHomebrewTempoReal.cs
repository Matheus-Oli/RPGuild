using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Homebrew;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o HomebrewChanged no <see cref="CampaignHub"/> (só ids: cada tela busca de novo). Criação escondida: só o mestre.
/// </summary>
public sealed class HubHomebrewTempoReal(IHubContext<CampaignHub> hub) : IHomebrewTempoReal
{
    public Task HomebrewMudouAsync(HomebrewMudouEvento evento, bool soOMestre, CancellationToken cancellationToken) =>
        hub.Clients
            .Group(soOMestre ? GruposDaCampanha.Mestre(evento.CampaignId) : GruposDaCampanha.Todos(evento.CampaignId))
            .SendAsync(CampaignHub.Eventos.HomebrewChanged, evento, cancellationToken);
}
