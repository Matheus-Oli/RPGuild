using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Notificacoes;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Notificacoes;

public sealed class AssinaturaDePushRepository(AppDbContext db) : IAssinaturaDePushRepository
{
    public async Task<IReadOnlyList<AssinaturaDePush>> ListarAsync(IReadOnlyCollection<Guid> userIds, CancellationToken cancellationToken) =>
        await db.AssinaturasDePush.AsNoTracking().Where(a => userIds.Contains(a.UserId)).ToListAsync(cancellationToken);

    public async Task GuardarAsync(AssinaturaDePush assinatura, int maximo, CancellationToken cancellationToken)
    {
        await db.AssinaturasDePush.Where(a => a.Endereco == assinatura.Endereco).ExecuteDeleteAsync(cancellationToken);
        db.AssinaturasDePush.Add(assinatura);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Duas abas do mesmo navegador ao mesmo tempo: a outra já gravou.
            db.ChangeTracker.Clear();
        }

        var sobram = db.AssinaturasDePush
            .Where(a => a.UserId == assinatura.UserId)
            .OrderByDescending(a => a.CreatedAt).ThenByDescending(a => a.Id)
            .Skip(maximo)
            .Select(a => a.Id);
        await db.AssinaturasDePush.Where(a => sobram.Contains(a.Id)).ExecuteDeleteAsync(cancellationToken);
    }

    public Task ApagarDoUsuarioAsync(Guid userId, string endereco, CancellationToken cancellationToken) =>
        db.AssinaturasDePush.Where(a => a.UserId == userId && a.Endereco == endereco).ExecuteDeleteAsync(cancellationToken);

    public Task ApagarTodasDoUsuarioAsync(Guid userId, CancellationToken cancellationToken) =>
        db.AssinaturasDePush.Where(a => a.UserId == userId).ExecuteDeleteAsync(cancellationToken);

    public async Task ApagarAsync(IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken)
    {
        if (ids.Count > 0)
        {
            await db.AssinaturasDePush.Where(a => ids.Contains(a.Id)).ExecuteDeleteAsync(cancellationToken);
        }
    }
}
