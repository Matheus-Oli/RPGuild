using Microsoft.EntityFrameworkCore;
using RPGuild.Application.ItensDaCampanha;
using RPGuild.Domain.ItensDaCampanha;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.ItensDaCampanha;

public sealed class ItensDaCampanhaRepository(AppDbContext db) : IItensDaCampanhaRepository
{
    public async Task<IReadOnlyList<ItemDaCampanha>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.ItensDaCampanha.AsNoTracking()
            .Where(i => i.CampaignId == campanhaId)
            .OrderBy(i => i.Nome).ThenBy(i => i.Id)
            .ToListAsync(cancellationToken);

    public Task<ItemDaCampanha?> BuscarAsync(Guid campanhaId, Guid itemId, CancellationToken cancellationToken) =>
        db.ItensDaCampanha.SingleOrDefaultAsync(i => i.Id == itemId && i.CampaignId == campanhaId, cancellationToken);

    public Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.ItensDaCampanha.CountAsync(i => i.CampaignId == campanhaId, cancellationToken);

    public async Task AdicionarAsync(ItemDaCampanha item, CancellationToken cancellationToken) =>
        await db.ItensDaCampanha.AddAsync(item, cancellationToken);

    public void Remover(ItemDaCampanha item) => db.ItensDaCampanha.Remove(item);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
