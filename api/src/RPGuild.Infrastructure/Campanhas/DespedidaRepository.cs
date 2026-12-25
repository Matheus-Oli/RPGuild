using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Campanhas;
using RPGuild.Domain.Documentos;
using RPGuild.Domain.Fichas;
using RPGuild.Domain.Oficina;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Campanhas;

public sealed class DespedidaRepository(AppDbContext db) : IDespedidaRepository
{
    public async Task<IReadOnlyList<Ficha>> FichasAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        await db.Fichas.AsNoTracking()
            .Where(f => f.CampaignId == campanhaId && f.OwnerId == userId)
            .OrderBy(f => f.Nome).ThenBy(f => f.Id)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<DocumentoDaDespedida>> DocumentosAsync(
        Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        await (
            from d in db.Documentos.AsNoTracking()
            where d.CampaignId == campanhaId
                && (d.OwnerId == userId || d.Visibilidade == VisibilidadeDoDocumento.Publica || d.VisivelPara.Contains(userId))
            join u in db.Users on d.OwnerId equals u.Id
            orderby d.Titulo, d.Id
            select new DocumentoDaDespedida(d, u.Nome))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<ItemSalvo>> SalvosDoMestreAsync(Guid userId, Guid mestreId, CancellationToken cancellationToken) =>
        await db.ItensSalvos.AsNoTracking()
            .Where(s => s.UserId == userId && s.AutorId == mestreId && s.DeCampanhaCancelada)
            .ToListAsync(cancellationToken);

    public async Task AdicionarSalvosAsync(IReadOnlyList<ItemSalvo> salvos, CancellationToken cancellationToken)
    {
        db.ItensSalvos.AddRange(salvos);
        await db.SaveChangesAsync(cancellationToken);
    }
}
