using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.LinksDeConvite;
using RPGuild.Domain.LinksDeConvite;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.LinksDeConvite;

public sealed class LinkDeConviteRepository(AppDbContext db) : ILinkDeConviteRepository
{
    public Task<LinkDeConvite?> BuscarPorCodigoAsync(string codigo, CancellationToken cancellationToken) =>
        db.LinksDeConvite.SingleOrDefaultAsync(l => l.Codigo == codigo, cancellationToken);

    public Task<LinkDeConvite?> BuscarDoAlvoAsync(Guid userId, Guid? campanhaId, CancellationToken cancellationToken) =>
        campanhaId is { } id
            ? db.LinksDeConvite.SingleOrDefaultAsync(l => l.CampaignId == id, cancellationToken)
            : db.LinksDeConvite.SingleOrDefaultAsync(l => l.CampaignId == null && l.UserId == userId, cancellationToken);

    public async Task<bool> AdicionarAsync(LinkDeConvite link, CancellationToken cancellationToken)
    {
        db.LinksDeConvite.Add(link);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            db.Entry(link).State = EntityState.Detached;
            return false;
        }
    }

    public void Remover(LinkDeConvite link) => db.LinksDeConvite.Remove(link);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
