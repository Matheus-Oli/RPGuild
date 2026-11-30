using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Tours;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Tours;

public sealed class TourRepository(AppDbContext db) : ITourRepository
{
    public async Task<IReadOnlyList<TourVistoResponse>> ListarAsync(Guid userId, CancellationToken cancellationToken) =>
        await db.ToursVistos
            .Where(t => t.UserId == userId)
            .OrderBy(t => t.Tour)
            .Select(t => new TourVistoResponse(t.Tour, t.Versao, t.VistoEm))
            .ToListAsync(cancellationToken);

    // Upsert: dois PUTs ao mesmo tempo não brigam pela PK, e o WHERE do conflito impede a versão de diminuir.
    public async Task MarcarVistoAsync(Guid userId, string tour, int versao, DateTimeOffset agora, CancellationToken cancellationToken) =>
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            INSERT INTO user_tours (user_id, tour, versao, visto_em)
            VALUES ({userId}, {tour}, {versao}, {agora})
            ON CONFLICT (user_id, tour) DO UPDATE
            SET versao = EXCLUDED.versao, visto_em = EXCLUDED.visto_em
            WHERE user_tours.versao <= EXCLUDED.versao
            """,
            cancellationToken);
}
