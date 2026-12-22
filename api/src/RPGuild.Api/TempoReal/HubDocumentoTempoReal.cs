using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Documentos;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra o DocumentChanged no <see cref="CampaignHub"/>: para o grupo da campanha, ou para o dono e os jogadores
/// escolhidos por ele (todas as conexões deles) e o grupo do mestre. Payload em camelCase (JSON do SignalR).
/// </summary>
public sealed class HubDocumentoTempoReal(IHubContext<CampaignHub> hub) : IDocumentoTempoReal
{
    public Task ParaOGrupoAsync(Guid campanhaId, DocumentoMudouEvento evento, CancellationToken cancellationToken) =>
        hub.Clients.Group(GruposDaCampanha.Todos(campanhaId)).SendAsync(CampaignHub.Eventos.DocumentChanged, evento, cancellationToken);

    public async Task ParaQuemVeAsync(
        Guid campanhaId,
        Guid donoId,
        IReadOnlyCollection<Guid> visivelPara,
        Guid mestreId,
        DocumentoMudouEvento evento,
        CancellationToken cancellationToken)
    {
        List<string> pessoas = [.. visivelPara.Append(donoId).Distinct().Select(id => id.ToString())];
        await hub.Clients.Users(pessoas).SendAsync(CampaignHub.Eventos.DocumentChanged, evento, cancellationToken);

        // Quando o dono é o mestre, ele já recebeu em todas as conexões: o grupo dele mandaria de novo.
        if (donoId != mestreId)
        {
            await hub.Clients.Group(GruposDaCampanha.Mestre(campanhaId)).SendAsync(CampaignHub.Eventos.DocumentChanged, evento, cancellationToken);
        }
    }
}
