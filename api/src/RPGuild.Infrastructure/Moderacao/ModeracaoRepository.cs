using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Moderacao;
using RPGuild.Application.Taberna;
using RPGuild.Domain.Moderacao;
using RPGuild.Domain.Oficina;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Moderacao;

public sealed class ModeracaoRepository(AppDbContext db) : IModeracaoRepository
{
    public Task<bool> EhAdministradorAsync(Guid userId, CancellationToken cancellationToken) =>
        db.Users.AnyAsync(u => u.Id == userId && u.EhAdministrador, cancellationToken);

    public async Task<IReadOnlyList<Guid>> ListarAdministradoresAsync(CancellationToken cancellationToken) =>
        await db.Users.Where(u => u.EhAdministrador).Select(u => u.Id).ToListAsync(cancellationToken);

    public async Task<bool> DenunciarAsync(Denuncia denuncia, CancellationToken cancellationToken)
    {
        db.Denuncias.Add(denuncia);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            db.Entry(denuncia).State = EntityState.Detached;
            return false;
        }
    }

    public Task<int> ContarAbertasAsync(Guid itemId, CancellationToken cancellationToken) =>
        db.Denuncias.CountAsync(d => d.ItemId == itemId && d.DecisaoId == null, cancellationToken);

    public async Task<IReadOnlyList<CriacaoDenunciada>> ListarAbertasAsync(int limite, CancellationToken cancellationToken)
    {
        var abertas = db.Denuncias.Where(d => d.DecisaoId == null)
            .GroupBy(d => d.ItemId)
            .Select(g => new { ItemId = g.Key, Total = g.Count(), Primeira = g.Min(d => d.CreatedAt) });
        var criacoes = await (
            from i in db.ItensDaOficina.AsNoTracking()
            join a in abertas on i.Id equals a.ItemId
            join u in db.Users on i.UserId equals u.Id
            orderby a.Total descending, a.Primeira, i.Id
            select new { Item = i, Autor = new PessoaDaLista(u.Id, u.Nome, u.Nick, u.AvatarPath) })
            .Take(limite)
            .ToListAsync(cancellationToken);

        var ids = criacoes.Select(c => c.Item.Id).ToList();
        var denuncias = await (
            from d in db.Denuncias.AsNoTracking()
            where ids.Contains(d.ItemId) && d.DecisaoId == null
            join u in db.Users on d.UserId equals u.Id
            orderby d.CreatedAt, d.Id
            select new DenunciaGuardada(d, new PessoaDaLista(u.Id, u.Nome, u.Nick, u.AvatarPath)))
            .ToListAsync(cancellationToken);
        var porItem = denuncias.ToLookup(d => d.Denuncia.ItemId);
        return [.. criacoes.Select(c => new CriacaoDenunciada(c.Item, c.Autor, [.. porItem[c.Item.Id]]))];
    }

    public async Task<(ItemDaOficina Item, IReadOnlyList<Denuncia> Denuncias)?> BuscarDenunciadaAsync(
        Guid itemId, CancellationToken cancellationToken)
    {
        var denuncias = await db.Denuncias.Where(d => d.ItemId == itemId && d.DecisaoId == null).ToListAsync(cancellationToken);
        return denuncias.Count > 0 && await BuscarItemAsync(itemId, cancellationToken) is { } item ? (item, denuncias) : null;
    }

    public Task<ItemDaOficina?> BuscarItemAsync(Guid itemId, CancellationToken cancellationToken) =>
        db.ItensDaOficina.SingleOrDefaultAsync(i => i.Id == itemId, cancellationToken);

    public Task<DecisaoDaModeracao?> BuscarDecisaoAsync(Guid id, CancellationToken cancellationToken) =>
        db.DecisoesDaModeracao.SingleOrDefaultAsync(d => d.Id == id, cancellationToken);

    public async Task<IReadOnlyList<DecisaoGuardada>> ListarDecisoesAsync(
        bool comContestacaoAberta, int pular, int limite, CancellationToken cancellationToken) =>
        await (
            from d in db.DecisoesDaModeracao.AsNoTracking()
            where (d.Contestacao != null && d.ContestacaoAceita == null) == comContestacaoAberta
            join u in db.Users on d.AutorId equals u.Id into autores
            from u in autores.DefaultIfEmpty()
            orderby d.CreatedAt descending, d.Id
            select new DecisaoGuardada(d, u == null ? null : new PessoaDaLista(u.Id, u.Nome, u.Nick, u.AvatarPath)))
            .Skip(pular)
            .Take(limite)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<AcaoDoAdministrador>> ListarHistoricoAsync(int pular, int limite, CancellationToken cancellationToken) =>
        await db.AcoesDosAdministradores.AsNoTracking()
            .OrderByDescending(a => a.CreatedAt).ThenBy(a => a.Id)
            .Skip(pular)
            .Take(limite)
            .ToListAsync(cancellationToken);

    public void Adicionar(DecisaoDaModeracao decisao) => db.DecisoesDaModeracao.Add(decisao);

    public void Adicionar(AcaoDoAdministrador acao) => db.AcoesDosAdministradores.Add(acao);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
