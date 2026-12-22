using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.SaidaDePlayer;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// O tempo real da saída de player no <see cref="CampaignHub"/>: o LeaveRequestChanged para o mestre e o jogador, e a
/// retirada das conexões do jogador removido dos grupos da campanha (inclusive o da bandeja) e dos
/// mapas mentais abertos. Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubSaidaTempoReal(
    IHubContext<CampaignHub> hub, ConexoesNaCampanha conexoes, PresencaNosMapasMentais nosMapasMentais) : ISaidaTempoReal
{
    public async Task PedidoDeSaidaMudouAsync(Guid jogadorId, PedidoDeSaidaMudouEvento evento, CancellationToken cancellationToken)
    {
        await hub.Clients.Group(GruposDaCampanha.Mestre(evento.CampaignId))
            .SendAsync(CampaignHub.Eventos.LeaveRequestChanged, evento, cancellationToken);
        await hub.Clients.User(jogadorId.ToString()).SendAsync(CampaignHub.Eventos.LeaveRequestChanged, evento, cancellationToken);
    }

    public async Task TirarDosGruposAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken)
    {
        foreach (var connectionId in conexoes.Retirar(campanhaId, userId))
        {
            await hub.Groups.RemoveFromGroupAsync(connectionId, GruposDaCampanha.Todos(campanhaId), cancellationToken);
            await hub.Groups.RemoveFromGroupAsync(connectionId, GruposDaCampanha.Mestre(campanhaId), cancellationToken);
            await hub.Groups.RemoveFromGroupAsync(connectionId, GruposDaCampanha.Bandeja(campanhaId), cancellationToken);
        }

        foreach (var mapa in nosMapasMentais.Retirar(campanhaId, userId))
        {
            await hub.Clients.Group(GruposDaCampanha.Todos(campanhaId)).SendAsync(
                CampaignHub.Eventos.MindMapPresenceChanged, PresencaNoMapaMental.De(mapa, nosMapasMentais), cancellationToken);
        }
    }
}
