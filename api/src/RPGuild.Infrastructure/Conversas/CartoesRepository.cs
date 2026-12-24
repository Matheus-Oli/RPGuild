using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Conversas;
using RPGuild.Application.Rolagens;
using RPGuild.Domain.Conversas;
using RPGuild.Domain.Documentos;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Conversas;

public sealed class CartoesRepository(AppDbContext db) : ICartoesRepository
{
    public async Task<RolagemParaMandar?> RolagemDeAsync(Guid userId, Guid rolagemId, CancellationToken cancellationToken)
    {
        var linha = await db.Rolagens
            .AsNoTracking()
            .Where(r => r.Id == rolagemId && r.UserId == userId)
            .Join(db.Users, r => r.UserId, u => u.Id, (r, u) => new { Rolagem = r, u.Nome, u.Nick, u.AvatarPath, u.CorDoDado, u.CorDaBandeja })
            .SingleOrDefaultAsync(cancellationToken);
        return linha is null
            ? null
            : new RolagemParaMandar(
                new RolagemGuardada(linha.Rolagem, new PessoaGuardada(userId, linha.Nome, linha.Nick, linha.AvatarPath)),
                new DadoEBandeja(linha.CorDoDado, linha.CorDaBandeja));
    }

    public async Task<IReadOnlyList<CampanhaParaMandarResponse>> DasCampanhasAsync(
        Guid userId, IReadOnlyCollection<Guid> participantes, CancellationToken cancellationToken)
    {
        // O mestre não está em campaign_members: conta à parte.
        var campanhas = await db.Campanhas
            .Where(c => participantes.Count == db.MembrosDeCampanha.Count(m => m.CampaignId == c.Id && participantes.Contains(m.UserId))
                + (participantes.Contains(c.OwnerId) ? 1 : 0))
            .OrderBy(c => c.Nome).ThenBy(c => c.Id)
            .Select(c => new { c.Id, c.Nome, c.OwnerId })
            .ToListAsync(cancellationToken);
        if (campanhas.Count == 0)
        {
            return [];
        }

        var ids = campanhas.Select(c => c.Id).ToList();
        var comoMestre = campanhas.Where(c => c.OwnerId == userId).Select(c => c.Id).ToList();
        var fichas = (await db.Fichas
            .Where(f => ids.Contains(f.CampaignId) && (f.OwnerId == userId || comoMestre.Contains(f.CampaignId)))
            .OrderBy(f => f.Nome).ThenBy(f => f.Id)
            .Select(f => new { f.CampaignId, f.Id, f.Nome })
            .ToListAsync(cancellationToken))
            .ToLookup(f => f.CampaignId, f => new ItemParaMandarResponse(f.Id, f.Nome));
        var documentos = (await db.Documentos
            .Where(d => ids.Contains(d.CampaignId) && (d.OwnerId == userId || d.Visibilidade == VisibilidadeDoDocumento.Publica))
            .OrderBy(d => d.Titulo).ThenBy(d => d.Id)
            .Select(d => new { d.CampaignId, d.Id, d.Titulo })
            .ToListAsync(cancellationToken))
            .ToLookup(d => d.CampaignId, d => new ItemParaMandarResponse(d.Id, d.Titulo));
        return
        [
            .. campanhas
                .Where(c => fichas.Contains(c.Id) || documentos.Contains(c.Id))
                .Select(c => new CampanhaParaMandarResponse(c.Id, c.Nome, [.. fichas[c.Id]], [.. documentos[c.Id]])),
        ];
    }

    public async Task<IReadOnlyDictionary<Guid, AcessoDoCartao>> AcessosAsync(
        IReadOnlyCollection<CartaoDaMensagem> cartoes, CancellationToken cancellationToken)
    {
        var fichaIds = cartoes.Where(c => c.Tipo == TipoDoCartao.Ficha).Select(c => c.ReferenciaId).Distinct().ToList();
        var documentoIds = cartoes.Where(c => c.Tipo == TipoDoCartao.Documento).Select(c => c.ReferenciaId).Distinct().ToList();
        var campanhaIds = cartoes.Select(c => c.CampanhaId).Distinct().ToList();

        var mestres = await db.Campanhas
            .Where(c => campanhaIds.Contains(c.Id))
            .ToDictionaryAsync(c => c.Id, c => c.OwnerId, cancellationToken);
        var jogadores = (await db.MembrosDeCampanha
            .Where(m => campanhaIds.Contains(m.CampaignId))
            .Select(m => new { m.CampaignId, m.UserId })
            .ToListAsync(cancellationToken))
            .ToLookup(m => m.CampaignId, m => m.UserId);
        var mesas = mestres.ToDictionary(m => m.Key, m => jogadores[m.Key].Append(m.Value).ToHashSet());

        var acessos = new Dictionary<Guid, AcessoDoCartao>();
        foreach (var f in await db.Fichas
            .Where(f => fichaIds.Contains(f.Id) && campanhaIds.Contains(f.CampaignId))
            .Select(f => new { f.Id, f.CampaignId, f.OwnerId })
            .ToListAsync(cancellationToken))
        {
            acessos[f.Id] = new(f.OwnerId, mestres[f.CampaignId], Publico: false, [], mesas[f.CampaignId]);
        }

        foreach (var d in await db.Documentos
            .Where(d => documentoIds.Contains(d.Id) && campanhaIds.Contains(d.CampaignId))
            .Select(d => new { d.Id, d.CampaignId, d.OwnerId, d.Visibilidade, d.VisivelPara })
            .ToListAsync(cancellationToken))
        {
            acessos[d.Id] = new(
                d.OwnerId, mestres[d.CampaignId], d.Visibilidade == VisibilidadeDoDocumento.Publica, d.VisivelPara, mesas[d.CampaignId]);
        }

        return acessos;
    }
}
