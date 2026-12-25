using Microsoft.EntityFrameworkCore;
using RPGuild.Application.VisaoGeral;
using RPGuild.Domain.Fichas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.VisaoGeral;

public sealed class VisaoGeralRepository(AppDbContext db) : IVisaoGeralRepository
{
    public async Task<(TotalResponse Contas, TotalResponse Campanhas, TotalResponse Fichas)> TotaisAsync(
        DateTimeOffset desde, CancellationToken cancellationToken) =>
        (
            new(await db.Users.CountAsync(cancellationToken), await db.Users.CountAsync(u => u.CreatedAt >= desde, cancellationToken)),
            new(await db.Campanhas.CountAsync(cancellationToken), await db.Campanhas.CountAsync(c => c.CreatedAt >= desde, cancellationToken)),
            new(await FichasAtivas.CountAsync(cancellationToken), await FichasAtivas.CountAsync(f => f.CreatedAt >= desde, cancellationToken)));

    // Sem as de campanhas canceladas, que também ficam fora do total de campanhas.
    private IQueryable<Ficha> FichasAtivas => db.Fichas.Where(f => db.Campanhas.Any(c => c.Id == f.CampaignId));

    // O token de renovação troca a cada poucos minutos de uso: a data de criação dele diz quando a pessoa esteve no site.
    public Task<int> AtivosAsync(DateTimeOffset desde, CancellationToken cancellationToken) =>
        db.RefreshTokens.Where(t => t.CreatedAt >= desde).Select(t => t.UserId).Distinct().CountAsync(cancellationToken);

    public async Task<(IReadOnlyList<DateTimeOffset> Contas, IReadOnlyList<DateTimeOffset> Campanhas)> DatasDeCriacaoAsync(
        CancellationToken cancellationToken) =>
        (
            await db.Users.Select(u => u.CreatedAt).ToListAsync(cancellationToken),
            await db.Campanhas.Select(c => c.CreatedAt).ToListAsync(cancellationToken));

    public async Task<IReadOnlyList<PorSistemaResponse>> PorSistemaAsync(CancellationToken cancellationToken) =>
        await db.SistemasDeJogo
            .Where(s => s.Ativo)
            .OrderBy(s => s.Id)
            .Select(s => new PorSistemaResponse(
                s.Slug, s.Nome, db.Campanhas.Count(c => c.SystemId == s.Id), db.ItensDaOficina.Count(i => i.SystemId == s.Id)))
            .ToListAsync(cancellationToken);
}
