using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Rolagens;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o RollCreated no <see cref="CampaignHub"/>: a completa para quem rolou (todas as conexões dele), a do mestre
/// para o mestre (o grupo dele e as conexões dele com a bandeja aberta que não estão nesse grupo) e a da bandeja para as
/// outras conexões com a bandeja aberta. Cada conexão recebe uma vez só. O RollRevealed vai para quem rolou, para o grupo
/// da campanha e para a bandeja. Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubRolagemTempoReal(IHubContext<CampaignHub> hub, ConexoesNaCampanha conexoes) : IRolagemTempoReal
{
    public async Task RolagemCriadaAsync(
        Guid campanhaId,
        Guid autorId,
        Guid mestreId,
        RolagemResponse completa,
        RolagemResponse paraOMestre,
        RolagemResponse paraABandeja,
        CancellationToken cancellationToken)
    {
        await hub.Clients.User(autorId.ToString()).SendAsync(CampaignHub.Eventos.RollCreated, completa, cancellationToken);

        // Quem rolou já recebeu em todas as conexões; o mestre recebe a dele pelo grupo dele (ou direto, na conexão
        // que abriu a bandeja sem entrar na campanha). Os dois ficam de fora do envio para a bandeja.
        var mestreNaBandeja = conexoes.ConexoesNaBandeja(campanhaId, mestreId);
        if (autorId != mestreId)
        {
            await hub.Clients.Group(GruposDaCampanha.Mestre(campanhaId)).SendAsync(CampaignHub.Eventos.RollCreated, paraOMestre, cancellationToken);
            var foraDoGrupo = mestreNaBandeja.Except(conexoes.Conexoes(campanhaId, mestreId)).ToList();
            if (foraDoGrupo.Count > 0)
            {
                await hub.Clients.Clients(foraDoGrupo).SendAsync(CampaignHub.Eventos.RollCreated, paraOMestre, cancellationToken);
            }
        }

        var jaReceberam = conexoes.ConexoesNaBandeja(campanhaId, autorId).Concat(mestreNaBandeja).Distinct().ToList();
        await hub.Clients.GroupExcept(GruposDaCampanha.Bandeja(campanhaId), jaReceberam)
            .SendAsync(CampaignHub.Eventos.RollCreated, paraABandeja, cancellationToken);
    }

    public async Task RolagemReveladaAsync(Guid campanhaId, Guid autorId, RolagemResponse revelada, CancellationToken cancellationToken)
    {
        await hub.Clients.User(autorId.ToString()).SendAsync(CampaignHub.Eventos.RollRevealed, revelada, cancellationToken);
        await hub.Clients.Groups([GruposDaCampanha.Todos(campanhaId), GruposDaCampanha.Bandeja(campanhaId)])
            .SendAsync(CampaignHub.Eventos.RollRevealed, revelada, cancellationToken);
    }
}
