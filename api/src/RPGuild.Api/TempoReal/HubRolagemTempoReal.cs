using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Rolagens;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o RollCreated no <see cref="CampaignHub"/>: para quem rolou (todas as conexões dele) e o grupo do mestre.
/// Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubRolagemTempoReal(IHubContext<CampaignHub> hub) : IRolagemTempoReal
{
    public async Task ParaOAutorEOMestreAsync(
        Guid campanhaId, Guid autorId, Guid mestreId, RolagemResponse rolagem, CancellationToken cancellationToken)
    {
        await hub.Clients.User(autorId.ToString()).SendAsync(CampaignHub.Eventos.RollCreated, rolagem, cancellationToken);

        // Quando quem rolou é o mestre, ele já recebeu em todas as conexões: o grupo dele mandaria de novo.
        if (autorId != mestreId)
        {
            await hub.Clients.Group(GruposDaCampanha.Mestre(campanhaId)).SendAsync(CampaignHub.Eventos.RollCreated, rolagem, cancellationToken);
        }
    }
}
