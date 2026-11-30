using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Sessoes;
using RPGuild.Domain.Sessoes;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Sessoes;

public sealed class LembreteRepository(AppDbContext db) : ILembreteRepository
{
    public async Task AdicionarAsync(LembreteDeSessao lembrete, CancellationToken cancellationToken) =>
        await db.LembretesDeSessao.AddAsync(lembrete, cancellationToken);

    public Task<LembreteDeSessao?> BuscarAsync(Guid lembreteId, CancellationToken cancellationToken) =>
        db.LembretesDeSessao.AsNoTracking().SingleOrDefaultAsync(l => l.Id == lembreteId, cancellationToken);

    public async Task<IReadOnlyList<LembreteDeSessao>> NaoEnviadosAsync(Guid sessaoId, CancellationToken cancellationToken) =>
        await db.LembretesDeSessao.Where(l => l.SessionId == sessaoId && l.EnviadoEm == null).ToListAsync(cancellationToken);

    public void Remover(LembreteDeSessao lembrete) => db.LembretesDeSessao.Remove(lembrete);

    public async Task<bool> MarcarEnviadoAsync(Guid lembreteId, DateTimeOffset agora, CancellationToken cancellationToken) =>
        await db.LembretesDeSessao
            .Where(l => l.Id == lembreteId && l.EnviadoEm == null)
            .ExecuteUpdateAsync(l => l.SetProperty(x => x.EnviadoEm, agora), cancellationToken) == 1;

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
