using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Musicas;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o MusicChanged no <see cref="CampaignHub"/>, para todos com a campanha aberta.
/// </summary>
public sealed class HubMusicaTempoReal(IHubContext<CampaignHub> hub) : IMusicaTempoReal
{
    public Task MudouAsync(MusicaMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampaignId)).SendAsync(CampaignHub.Eventos.MusicChanged, evento, cancellationToken);
}
