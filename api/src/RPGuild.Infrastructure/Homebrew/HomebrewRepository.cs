using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Homebrew;
using RPGuild.Domain.Homebrew;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Homebrew;

public sealed class HomebrewRepository(AppDbContext db) : IHomebrewRepository
{
    public async Task<IReadOnlyList<CriacaoDaCampanha>> ListarAsync(
        Guid campanhaId, bool soLiberadas, CancellationToken cancellationToken) =>
        await db.Homebrew.AsNoTracking()
            .Where(c => c.CampaignId == campanhaId && (!soLiberadas || c.Liberada))
            .OrderBy(c => c.Nome).ThenBy(c => c.Id)
            .ToListAsync(cancellationToken);

    public Task<CriacaoDaCampanha?> BuscarAsync(Guid campanhaId, Guid id, CancellationToken cancellationToken) =>
        db.Homebrew.SingleOrDefaultAsync(c => c.Id == id && c.CampaignId == campanhaId, cancellationToken);

    public Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.Homebrew.CountAsync(c => c.CampaignId == campanhaId, cancellationToken);

    public async Task AdicionarAsync(CriacaoDaCampanha criacao, CancellationToken cancellationToken) =>
        await db.Homebrew.AddAsync(criacao, cancellationToken);

    public void Remover(CriacaoDaCampanha criacao) => db.Homebrew.Remove(criacao);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
