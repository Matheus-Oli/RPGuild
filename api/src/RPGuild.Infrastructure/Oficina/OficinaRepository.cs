using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Oficina;
using RPGuild.Application.Taberna;
using RPGuild.Domain.Oficina;
using RPGuild.Domain.Taberna;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Oficina;

public sealed class OficinaRepository(AppDbContext db) : IOficinaRepository
{
    private const string EscapeDoLike = "\\";

    public async Task<IReadOnlyList<ItemGuardado>> ListarDaComunidadeAsync(
        FiltroDaComunidade filtro, Guid quemVe, int pular, int limite, CancellationToken cancellationToken)
    {
        var itens = db.ItensDaOficina.Where(i => i.Publica && i.RemocaoId == null);
        if (filtro.SistemaId is { } sistemaId)
        {
            itens = itens.Where(i => i.SystemId == sistemaId);
        }

        if (filtro.Tipo is { } tipo)
        {
            itens = itens.Where(i => i.Tipo == tipo);
        }

        if (filtro.SoDeAmigos)
        {
            itens = itens.Where(i => db.Amizades.Any(a => a.Status == StatusDaAmizade.Aceita
                && ((a.RequesterId == quemVe && a.AddresseeId == i.UserId) || (a.AddresseeId == quemVe && a.RequesterId == i.UserId))));
        }

        if (filtro.Busca is { } busca)
        {
            var padrao = $"%{EscaparLike(busca)}%";
            itens = itens.Where(i =>
                EF.Functions.ILike(EF.Functions.Unaccent(i.Nome), EF.Functions.Unaccent(padrao), EscapeDoLike)
                || db.Users.Any(u => u.Id == i.UserId
                    && (EF.Functions.ILike(EF.Functions.Unaccent(u.Nome), EF.Functions.Unaccent(padrao), EscapeDoLike)
                        || EF.Functions.ILike(u.Nick, padrao, EscapeDoLike))));
        }

        var ordem = filtro.MaisSalvas
            ? itens.OrderByDescending(i => db.ItensSalvos.Count(s => s.ItemId == i.Id)).ThenByDescending(i => i.CreatedAt).ThenBy(i => i.Id)
            : itens.OrderByDescending(i => i.CreatedAt).ThenBy(i => i.Id);
        return await Guardados(ordem, quemVe).Skip(pular).Take(limite).ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ItemGuardado>> ListarDoAutorAsync(
        Guid autorId, Guid quemVe, bool soPublicas, CancellationToken cancellationToken) =>
        await Guardados(
                db.ItensDaOficina.Where(i => i.UserId == autorId && (!soPublicas || (i.Publica && i.RemocaoId == null)))
                    .OrderByDescending(i => i.CreatedAt).ThenBy(i => i.Id),
                quemVe)
            .ToListAsync(cancellationToken);

    public Task<ItemGuardado?> VerPorCodigoAsync(string codigo, Guid quemVe, CancellationToken cancellationToken) =>
        Guardados(db.ItensDaOficina.Where(i => i.Codigo == codigo && (i.RemocaoId == null || i.UserId == quemVe)), quemVe).SingleOrDefaultAsync(cancellationToken);

    public Task<ItemDaOficina?> BuscarAsync(Guid autorId, Guid id, CancellationToken cancellationToken) =>
        db.ItensDaOficina.SingleOrDefaultAsync(i => i.Id == id && i.UserId == autorId, cancellationToken);

    public Task<int> ContarDoAutorAsync(Guid autorId, bool soPublicas, CancellationToken cancellationToken) =>
        db.ItensDaOficina.CountAsync(i => i.UserId == autorId && (!soPublicas || (i.Publica && i.RemocaoId == null)), cancellationToken);

    public async Task AdicionarAsync(ItemDaOficina item, CancellationToken cancellationToken) =>
        await db.ItensDaOficina.AddAsync(item, cancellationToken);

    public void Remover(ItemDaOficina item) => db.ItensDaOficina.Remove(item);

    public async Task<IReadOnlyList<SalvoGuardado>> ListarSalvosAsync(Guid userId, CancellationToken cancellationToken) =>
        await (
            from s in db.ItensSalvos.AsNoTracking()
            where s.UserId == userId
            join i in db.ItensDaOficina on s.ItemId equals i.Id into itens
            from i in itens.DefaultIfEmpty()
            join u in db.Users on s.AutorId equals u.Id into autores
            from u in autores.DefaultIfEmpty()
            orderby s.CreatedAt descending, s.Id
            select new SalvoGuardado(
                s,
                u == null ? null : new PessoaDaLista(u.Id, u.Nome, u.Nick, u.AvatarPath),
                i == null ? null : i.RemocaoId != null ? s.Versao : i.Versao))
            .ToListAsync(cancellationToken);

    public async Task<(ItemSalvo Salvo, ItemDaOficina? Item)?> BuscarSalvoAsync(Guid userId, Guid id, CancellationToken cancellationToken)
    {
        var salvo = await db.ItensSalvos.SingleOrDefaultAsync(s => s.Id == id && s.UserId == userId, cancellationToken);
        if (salvo is null)
        {
            return null;
        }

        return (salvo, await db.ItensDaOficina.AsNoTracking().SingleOrDefaultAsync(i => i.Id == salvo.ItemId, cancellationToken));
    }

    public Task<int> ContarSalvosAsync(Guid userId, CancellationToken cancellationToken) =>
        db.ItensSalvos.CountAsync(s => s.UserId == userId, cancellationToken);

    public async Task SalvarCopiaAsync(ItemSalvo salvo, CancellationToken cancellationToken)
    {
        db.ItensSalvos.Add(salvo);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            db.Entry(salvo).State = EntityState.Detached;
        }
    }

    public void RemoverSalvo(ItemSalvo salvo) => db.ItensSalvos.Remove(salvo);

    public async Task<IReadOnlyList<ItemSalvo>> ParaAvisarAsync(Guid itemId, CancellationToken cancellationToken) =>
        await db.ItensSalvos.Where(s => s.ItemId == itemId && !s.Avisado).ToListAsync(cancellationToken);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);

    private IQueryable<ItemGuardado> Guardados(IQueryable<ItemDaOficina> itens, Guid quemVe) =>
        from i in itens.AsNoTracking()
        join u in db.Users on i.UserId equals u.Id
        select new ItemGuardado(
            i,
            new PessoaDaLista(u.Id, u.Nome, u.Nick, u.AvatarPath),
            db.ItensSalvos.Count(s => s.ItemId == i.Id),
            db.ItensSalvos.Where(s => s.ItemId == i.Id && s.UserId == quemVe).Select(s => (Guid?)s.Id).FirstOrDefault(),
            db.Denuncias.Any(d => d.ItemId == i.Id && d.UserId == quemVe));

    private static string EscaparLike(string texto) =>
        texto.Replace(EscapeDoLike, EscapeDoLike + EscapeDoLike).Replace("%", EscapeDoLike + "%").Replace("_", EscapeDoLike + "_");
}
