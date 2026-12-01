using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Fichas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Fichas;

public sealed class LayoutDaFichaRepository(AppDbContext db) : ILayoutDaFichaRepository
{
    public Task<string?> BuscarAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken) =>
        db.LayoutsDeFicha
            .Where(l => l.UserId == userId && l.CharacterId == fichaId)
            .Select(l => l.Layout)
            .SingleOrDefaultAsync(cancellationToken);

    // Upsert: dois PUTs ao mesmo tempo não brigam pela PK; vale o último.
    public async Task SalvarAsync(Guid userId, Guid fichaId, string layout, DateTimeOffset agora, CancellationToken cancellationToken) =>
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            INSERT INTO character_layouts (user_id, character_id, layout, updated_at)
            VALUES ({userId}, {fichaId}, CAST({layout} AS jsonb), {agora})
            ON CONFLICT (user_id, character_id) DO UPDATE
            SET layout = EXCLUDED.layout, updated_at = EXCLUDED.updated_at
            """,
            cancellationToken);

    public async Task RemoverAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken) =>
        await db.LayoutsDeFicha
            .Where(l => l.UserId == userId && l.CharacterId == fichaId)
            .ExecuteDeleteAsync(cancellationToken);

    public async Task RemoverDoUsuarioNaCampanhaAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken) =>
        await db.LayoutsDeFicha
            .Where(l => l.UserId == userId && db.Fichas.Any(f => f.Id == l.CharacterId && f.CampaignId == campanhaId))
            .ExecuteDeleteAsync(cancellationToken);
}
