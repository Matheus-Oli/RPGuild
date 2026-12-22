using Microsoft.EntityFrameworkCore;
using RPGuild.Application.MapasMentais;
using RPGuild.Domain.MapasMentais;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.MapasMentais;

public sealed class MapaMentalRepository(AppDbContext db) : IMapaMentalRepository
{
    public async Task<IReadOnlyList<MapaMental>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.MapasMentais.AsNoTracking()
            .Where(m => m.CampaignId == campanhaId)
            .OrderBy(m => m.CreatedAt).ThenBy(m => m.Id)
            .ToListAsync(cancellationToken);

    public Task<MapaMental?> LerAsync(Guid campanhaId, Guid mapaId, CancellationToken cancellationToken) =>
        db.MapasMentais.AsNoTracking().SingleOrDefaultAsync(m => m.Id == mapaId && m.CampaignId == campanhaId, cancellationToken);

    public Task<MapaMental?> BuscarParaAlterarAsync(Guid campanhaId, Guid mapaId, CancellationToken cancellationToken) =>
        db.MapasMentais
            .FromSql($"SELECT * FROM campaign_mind_maps WHERE id = {mapaId} AND campaign_id = {campanhaId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

    public Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.MapasMentais.CountAsync(m => m.CampaignId == campanhaId, cancellationToken);

    public async Task AdicionarAsync(MapaMental mapa, CancellationToken cancellationToken) =>
        await db.MapasMentais.AddAsync(mapa, cancellationToken);

    public void Remover(MapaMental mapa) => db.MapasMentais.Remove(mapa);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
