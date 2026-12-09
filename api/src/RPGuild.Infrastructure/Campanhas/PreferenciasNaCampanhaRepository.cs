using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Campanhas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Campanhas;

public sealed class PreferenciasNaCampanhaRepository(AppDbContext db) : IPreferenciasNaCampanhaRepository
{
    public Task<PreferenciasNaCampanhaResponse?> BuscarAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken) =>
        db.PreferenciasNaCampanha
            .Where(p => p.UserId == userId && p.CampaignId == campanhaId)
            .Select(p => new PreferenciasNaCampanhaResponse(p.UsarTemaDoSistema))
            .SingleOrDefaultAsync(cancellationToken);

    // Upsert: dois PUTs ao mesmo tempo não brigam pela PK; vale o último.
    public async Task SalvarAsync(
        Guid userId, Guid campanhaId, bool usarTemaDoSistema, DateTimeOffset agora, CancellationToken cancellationToken) =>
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            INSERT INTO campaign_preferences (user_id, campaign_id, use_system_theme, updated_at)
            VALUES ({userId}, {campanhaId}, {usarTemaDoSistema}, {agora})
            ON CONFLICT (user_id, campaign_id) DO UPDATE
            SET use_system_theme = EXCLUDED.use_system_theme, updated_at = EXCLUDED.updated_at
            """,
            cancellationToken);
}
