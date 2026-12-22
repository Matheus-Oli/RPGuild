using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Tecnosferas;
using RPGuild.Domain.Tecnosferas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Tecnosferas;

public sealed class BauRepository(AppDbContext db) : IBauRepository
{
    public async Task<IReadOnlyList<EsferaDoBau>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.EsferasDoBau.AsNoTracking()
            .Where(e => e.CampaignId == campanhaId)
            .OrderBy(e => e.Tipo).ThenBy(e => e.Nome).ThenBy(e => e.Id)
            .ToListAsync(cancellationToken);

    public Task<EsferaDoBau?> BuscarParaAlterarAsync(Guid campanhaId, Guid esferaId, CancellationToken cancellationToken) =>
        db.EsferasDoBau
            .FromSql($"SELECT * FROM campaign_technospheres WHERE id = {esferaId} AND campaign_id = {campanhaId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

    public Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.EsferasDoBau.CountAsync(e => e.CampaignId == campanhaId, cancellationToken);

    public async Task AdicionarAsync(EsferaDoBau esfera, CancellationToken cancellationToken) =>
        await db.EsferasDoBau.AddAsync(esfera, cancellationToken);

    public void Remover(EsferaDoBau esfera) => db.EsferasDoBau.Remove(esfera);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
