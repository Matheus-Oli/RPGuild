using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Fichas;
using RPGuild.Domain.Fichas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Fichas;

public sealed class FichaRepository(AppDbContext db) : IFichaRepository
{
    public async Task AdicionarAsync(Ficha ficha, CancellationToken cancellationToken) =>
        await db.Fichas.AddAsync(ficha, cancellationToken);

    public async Task<FichaGuardada?> BuscarAsync(Guid fichaId, CancellationToken cancellationToken)
    {
        var ficha = await db.Fichas.SingleOrDefaultAsync(f => f.Id == fichaId, cancellationToken);
        return ficha is null ? null : await ComPessoasAsync(ficha, cancellationToken);
    }

    public async Task<FichaGuardada?> BuscarParaAlterarAsync(Guid fichaId, CancellationToken cancellationToken)
    {
        var ficha = await db.Fichas
            .FromSql($"SELECT * FROM characters WHERE id = {fichaId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);
        return ficha is null ? null : await ComPessoasAsync(ficha, cancellationToken);
    }

    public async Task<IReadOnlyList<FichaDaLista>> ListarDaCampanhaAsync(
        Guid campanhaId, Guid mestreId, Guid? donoId, CancellationToken cancellationToken) =>
        await (
            from f in db.Fichas.AsNoTracking()
            where f.CampaignId == campanhaId && (donoId == null || f.OwnerId == donoId)
            join u in db.Users on f.OwnerId equals u.Id
            orderby f.UpdatedAt descending
            select new FichaDaLista(
                f.Id, f.Nome, f.RetratoPath, new PessoaGuardada(
                    u.Id,
                    u.Nome,
                    u.Nick,
                    db.FotosNasCampanhas.Where(x => x.CampaignId == f.CampaignId && x.UserId == u.Id).Select(x => x.Path).FirstOrDefault() ?? u.AvatarPath), f.OwnerId == mestreId, f.UpdatedAt, f.Pronta))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<ProntaGuardada>> ListarProntasAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await (
            from f in db.Fichas.AsNoTracking()
            where f.CampaignId == campanhaId && f.Pronta
            join u in db.Users on f.OwnerId equals u.Id
            orderby f.Nome, f.Id
            select new ProntaGuardada(f, new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(x => x.CampaignId == campanhaId && x.UserId == u.Id).Select(x => x.Path).FirstOrDefault() ?? u.AvatarPath)))
            .ToListAsync(cancellationToken);

    public Task<Guid?> CampanhaDaFichaAsync(Guid fichaId, CancellationToken cancellationToken) =>
        db.Fichas.Where(f => f.Id == fichaId).Select(f => (Guid?)f.CampaignId).SingleOrDefaultAsync(cancellationToken);

    public Task<bool> TemProntaAsync(Guid campanhaId, Guid jogadorId, CancellationToken cancellationToken) =>
        db.Fichas.AnyAsync(f => f.CampaignId == campanhaId && f.OwnerId == jogadorId && f.Pronta, cancellationToken);

    public async Task<IReadOnlyList<Ficha>> DoDonoNaCampanhaAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken) =>
        await db.Fichas.Where(f => f.CampaignId == campanhaId && f.OwnerId == donoId).ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<string>> DadosDosJogadoresAsync(Guid campanhaId, Guid mestreId, CancellationToken cancellationToken) =>
        await db.Fichas.AsNoTracking()
            .Where(f => f.CampaignId == campanhaId && f.OwnerId != mestreId)
            .Select(f => f.Dados)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyCollection<Guid>> ExistentesAsync(IReadOnlyCollection<Guid> fichaIds, CancellationToken cancellationToken) =>
        await db.Fichas.Where(f => fichaIds.Contains(f.Id)).Select(f => f.Id).ToListAsync(cancellationToken);

    public void Remover(Ficha ficha) => db.Fichas.Remove(ficha);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);

    private async Task<FichaGuardada?> ComPessoasAsync(Ficha ficha, CancellationToken cancellationToken)
    {
        var mestreId = await db.Campanhas.Where(c => c.Id == ficha.CampaignId).Select(c => (Guid?)c.OwnerId).SingleOrDefaultAsync(cancellationToken);
        if (mestreId is null)
        {
            // Campanha cancelada: a ficha só abre na página de despedida.
            return null;
        }

        var dono = await db.Users
            .Where(u => u.Id == ficha.OwnerId)
            .Select(u => new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == ficha.CampaignId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath))
            .SingleAsync(cancellationToken);
        return new FichaGuardada(ficha, mestreId.Value, dono);
    }
}
