using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Musicas;
using RPGuild.Domain.Musicas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Musicas;

public sealed class MusicaRepository(AppDbContext db) : IMusicaRepository
{
    public async Task<IReadOnlyList<MusicaDaCampanha>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.MusicasDaCampanha.AsNoTracking()
            .Where(m => m.CampaignId == campanhaId)
            .OrderBy(m => m.CreatedAt).ThenBy(m => m.Id)
            .ToListAsync(cancellationToken);

    public Task<MusicaDaCampanha?> BuscarAsync(Guid campanhaId, Guid musicaId, CancellationToken cancellationToken) =>
        db.MusicasDaCampanha.SingleOrDefaultAsync(m => m.Id == musicaId && m.CampaignId == campanhaId, cancellationToken);

    public Task<TocadorDaCampanha?> TocadorAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.TocadoresDaCampanha.AsNoTracking().SingleOrDefaultAsync(t => t.CampaignId == campanhaId, cancellationToken);

    public async Task<TocadorDaCampanha> TocadorParaAlterarAsync(
        Guid campanhaId, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        await db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO campaign_music_player (campaign_id, playing, position_ms, started_at, repeat, version)
            VALUES ({campanhaId}, false, 0, {agora}, {TocadorDaCampanha.RepetirTodas}, 0)
            ON CONFLICT (campaign_id) DO NOTHING
            """,
            cancellationToken);
        return await db.TocadoresDaCampanha
            .FromSql($"SELECT * FROM campaign_music_player WHERE campaign_id = {campanhaId} FOR UPDATE")
            .SingleAsync(cancellationToken);
    }

    public async Task AdicionarAsync(MusicaDaCampanha musica, CancellationToken cancellationToken) =>
        await db.MusicasDaCampanha.AddAsync(musica, cancellationToken);

    public void Remover(MusicaDaCampanha musica) => db.MusicasDaCampanha.Remove(musica);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
