using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Rolagens;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Rolagens;

public sealed class EstatisticasDeRolagemRepository(AppDbContext db) : IEstatisticasDeRolagemRepository
{
    public Task SomarAsync(Guid userId, int sistemaId, Critico critico, CancellationToken cancellationToken)
    {
        var sucesso = critico == Critico.Sucesso ? 1 : 0;
        var falha = critico == Critico.Falha ? 1 : 0;
        return db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO roll_stats AS s (user_id, system_id, total, criticos, falhas_criticas)
            VALUES ({userId}, {sistemaId}, 1, {sucesso}, {falha})
            ON CONFLICT (user_id, system_id) DO UPDATE SET
                total = s.total + 1,
                criticos = s.criticos + EXCLUDED.criticos,
                falhas_criticas = s.falhas_criticas + EXCLUDED.falhas_criticas
            """,
            cancellationToken);
    }

    public async Task<EstatisticaDoSistemaResponse[]> ListarAsync(Guid userId, CancellationToken cancellationToken) =>
        await db.EstatisticasDeRolagens.AsNoTracking()
            .Where(e => e.UserId == userId)
            .Join(db.SistemasDeJogo, e => e.SystemId, s => s.Id, (e, s) => new { e, s })
            .OrderByDescending(l => l.e.Total)
            .ThenBy(l => l.s.Id)
            .Select(l => new EstatisticaDoSistemaResponse(
                new SistemaDaCampanhaResponse(l.s.Slug, l.s.Nome), l.e.Total, l.e.Criticos, l.e.FalhasCriticas))
            .ToArrayAsync(cancellationToken);
}
