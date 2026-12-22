using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Clocks;
using RPGuild.Domain.Clocks;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Clocks;

public sealed class ClockRepository(AppDbContext db) : IClockRepository
{
    public async Task<IReadOnlyList<ClockDaCampanha>> DaCampanhaAsync(
        Guid campanhaId, bool soVisiveis, CancellationToken cancellationToken) =>
        await db.ClocksDeCampanha.AsNoTracking()
            .Where(c => c.CampaignId == campanhaId && (!soVisiveis || c.VisivelParaJogadores))
            .OrderBy(c => c.Ordem).ThenBy(c => c.Id)
            .ToListAsync(cancellationToken);

    public Task<ClockDaCampanha?> BuscarParaAlterarAsync(Guid campanhaId, Guid clockId, CancellationToken cancellationToken) =>
        db.ClocksDeCampanha
            .FromSql($"SELECT * FROM campaign_clocks WHERE id = {clockId} AND campaign_id = {campanhaId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<ClockDaCampanha>> TodosParaAlterarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.ClocksDeCampanha
            .FromSql($"SELECT * FROM campaign_clocks WHERE campaign_id = {campanhaId} FOR UPDATE")
            .ToListAsync(cancellationToken);

    public async Task<int> ProximaOrdemAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        (await db.ClocksDeCampanha
            .Where(c => c.CampaignId == campanhaId)
            .MaxAsync(c => (int?)c.Ordem, cancellationToken) ?? -1) + 1;

    public async Task AdicionarAsync(ClockDaCampanha clock, CancellationToken cancellationToken) =>
        await db.ClocksDeCampanha.AddAsync(clock, cancellationToken);

    public void Remover(ClockDaCampanha clock) => db.ClocksDeCampanha.Remove(clock);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
