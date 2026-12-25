using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Fichas;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra os eventos de ficha no <see cref="CampaignHub"/>, direto para os usuários (todas as conexões deles), sem
/// passar pelo grupo da campanha. Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubFichaTempoReal(IHubContext<CampaignHub> hub) : IFichaTempoReal
{
    public Task FichaAtualizadaAsync(IReadOnlyCollection<Guid> userIds, FichaAtualizadaEvento evento, CancellationToken cancellationToken) =>
        Usuarios(userIds).SendAsync(CampaignHub.Eventos.CharacterUpdated, evento, cancellationToken);

    public Task FichaExcluidaAsync(IReadOnlyCollection<Guid> userIds, FichaExcluidaEvento evento, CancellationToken cancellationToken) =>
        Usuarios(userIds).SendAsync(CampaignHub.Eventos.CharacterDeleted, evento, cancellationToken);

    public Task ProntasMudaramAsync(ProntasMudaramEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(evento.CampanhaId)).SendAsync(CampaignHub.Eventos.ReadyCharactersChanged, evento, cancellationToken);

    private IClientProxy Usuarios(IReadOnlyCollection<Guid> userIds) => hub.Clients.Users([.. userIds.Select(id => id.ToString())]);
}
