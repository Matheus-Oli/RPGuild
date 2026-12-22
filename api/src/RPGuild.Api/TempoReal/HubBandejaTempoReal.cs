using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Rolagens;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra os eventos da bandeja no <see cref="CampaignHub"/>: TrayPresenceChanged e TrayModeChanged para o grupo da
/// campanha; RollRequestChanged completo para o grupo do mestre e sem a CD para as outras conexões do grupo da campanha.
/// </summary>
public sealed class HubBandejaTempoReal(IHubContext<CampaignHub> hub, ConexoesNaCampanha conexoes) : IBandejaTempoReal
{
    public Task PresencaMudouAsync(Guid campanhaId, PresencaNaBandejaEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(campanhaId)).SendAsync(CampaignHub.Eventos.TrayPresenceChanged, evento, cancellationToken);

    public Task ModoMudouAsync(Guid campanhaId, ModoDaBandejaEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(campanhaId)).SendAsync(CampaignHub.Eventos.TrayModeChanged, evento, cancellationToken);

    public async Task PedidoMudouAsync(
        Guid campanhaId, Guid mestreId, PedidoDeTesteMudouEvento completo, PedidoDeTesteMudouEvento semCd, CancellationToken cancellationToken)
    {
        await hub.Clients.Group(GruposDaCampanha.Mestre(campanhaId)).SendAsync(CampaignHub.Eventos.RollRequestChanged, completo, cancellationToken);

        // As conexões do mestre no grupo da campanha são as mesmas do grupo dele: ficam de fora da versão sem a CD.
        await hub.Clients.GroupExcept(GruposDaCampanha.Todos(campanhaId), conexoes.Conexoes(campanhaId, mestreId))
            .SendAsync(CampaignHub.Eventos.RollRequestChanged, semCd, cancellationToken);
    }

    public async Task AlvosMudaramAsync(
        Guid campanhaId, Guid mestreId, AlvosDoConflitoEvento completo, AlvosDoConflitoEvento semDefesas, CancellationToken cancellationToken)
    {
        await hub.Clients.Group(GruposDaCampanha.Mestre(campanhaId)).SendAsync(CampaignHub.Eventos.TrayTargetsChanged, completo, cancellationToken);
        await hub.Clients.GroupExcept(GruposDaCampanha.Todos(campanhaId), conexoes.Conexoes(campanhaId, mestreId))
            .SendAsync(CampaignHub.Eventos.TrayTargetsChanged, semDefesas, cancellationToken);
    }
}
