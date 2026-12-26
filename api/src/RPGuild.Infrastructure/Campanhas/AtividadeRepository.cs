using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Campanhas;
using RPGuild.Domain.Campanhas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Campanhas;

public sealed class AtividadeRepository(AppDbContext db) : IAtividadeRepository
{
    public async Task AdicionarAsync(AtividadeDaCampanha atividade, CancellationToken cancellationToken) =>
        await db.AtividadesDeCampanha.AddAsync(atividade, cancellationToken);

    public async Task<IReadOnlyList<AtividadeGuardada>> UltimasAsync(Guid campanhaId, int limite, CancellationToken cancellationToken) =>
        await (
            from a in db.AtividadesDeCampanha.AsNoTracking()
            where a.CampaignId == campanhaId
            join u in db.Users on a.UserId equals u.Id into autores
            from u in autores.DefaultIfEmpty()
            orderby a.CreatedAt descending, a.Id descending
            select new AtividadeGuardada(
                a.Id,
                a.Tipo,
                a.UserId,
                u == null ? null : db.FotosNasCampanhas.Where(f => f.CampaignId == campanhaId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath,
                a.Dados,
                a.CreatedAt))
            .Take(limite)
            .ToListAsync(cancellationToken);
}
