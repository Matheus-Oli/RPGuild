using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Veiculos;
using RPGuild.Domain.Veiculos;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Veiculos;

public sealed class VeiculoRepository(AppDbContext db) : IVeiculoRepository
{
    public async Task<IReadOnlyList<VeiculoDoGrupo>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.VeiculosDoGrupo.AsNoTracking()
            .Where(v => v.CampaignId == campanhaId)
            .OrderBy(v => v.CreatedAt).ThenBy(v => v.Id)
            .ToListAsync(cancellationToken);

    public Task<VeiculoDoGrupo?> BuscarParaAlterarAsync(Guid campanhaId, Guid veiculoId, CancellationToken cancellationToken) =>
        db.VeiculosDoGrupo
            .FromSql($"SELECT * FROM campaign_vehicles WHERE id = {veiculoId} AND campaign_id = {campanhaId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

    public Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.VeiculosDoGrupo.CountAsync(v => v.CampaignId == campanhaId, cancellationToken);

    public async Task AdicionarAsync(VeiculoDoGrupo veiculo, CancellationToken cancellationToken) =>
        await db.VeiculosDoGrupo.AddAsync(veiculo, cancellationToken);

    public void Remover(VeiculoDoGrupo veiculo) => db.VeiculosDoGrupo.Remove(veiculo);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
