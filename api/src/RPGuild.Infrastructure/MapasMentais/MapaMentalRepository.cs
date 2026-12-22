using Microsoft.EntityFrameworkCore;
using RPGuild.Application.MapasMentais;
using RPGuild.Domain.MapasMentais;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.MapasMentais;

public sealed class MapaMentalRepository(AppDbContext db) : IMapaMentalRepository
{
    public async Task<IReadOnlyList<MapaMental>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.MapasMentais.AsNoTracking()
            .Where(m => m.CampaignId == campanhaId)
            .OrderBy(m => m.CreatedAt).ThenBy(m => m.Id)
            .ToListAsync(cancellationToken);

    public Task<MapaMental?> LerAsync(Guid campanhaId, Guid mapaId, CancellationToken cancellationToken) =>
        db.MapasMentais.AsNoTracking().SingleOrDefaultAsync(m => m.Id == mapaId && m.CampaignId == campanhaId, cancellationToken);

    public Task<MapaMental?> BuscarParaAlterarAsync(Guid campanhaId, Guid mapaId, CancellationToken cancellationToken) =>
        db.MapasMentais
            .FromSql($"SELECT * FROM campaign_mind_maps WHERE id = {mapaId} AND campaign_id = {campanhaId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

    public Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.MapasMentais.CountAsync(m => m.CampaignId == campanhaId, cancellationToken);

    public async Task AdicionarAsync(MapaMental mapa, CancellationToken cancellationToken) =>
        await db.MapasMentais.AddAsync(mapa, cancellationToken);

    public void Remover(MapaMental mapa) => db.MapasMentais.Remove(mapa);

    public async Task<IReadOnlyList<string>> ConteudosAsync(Guid campanhaId, Guid? mapaId, CancellationToken cancellationToken)
    {
        var daCampanha = db.MapasMentais.Where(m => m.CampaignId == campanhaId && (mapaId == null || m.Id == mapaId));
        return
        [
            .. await daCampanha.Select(m => m.Conteudo).ToListAsync(cancellationToken),
            .. await db.VersoesDosMapasMentais
                .Where(v => daCampanha.Any(m => m.Id == v.MapaId))
                .Select(v => v.Conteudo)
                .ToListAsync(cancellationToken),
        ];
    }

    public Task<bool> UsaImagemAsync(string path, CancellationToken cancellationToken) =>
        db.Database
            .SqlQuery<bool>($"""
                SELECT EXISTS (SELECT 1 FROM campaign_mind_maps WHERE strpos(content::text, {path}) > 0)
                    OR EXISTS (SELECT 1 FROM campaign_mind_map_versions WHERE strpos(content::text, {path}) > 0) AS "Value"
                """)
            .SingleAsync(cancellationToken);

    public async Task<IReadOnlyList<VersaoDoMapaMental>> VersoesAsync(Guid mapaId, CancellationToken cancellationToken) =>
        await db.VersoesDosMapasMentais.AsNoTracking()
            .Where(v => v.MapaId == mapaId)
            .OrderByDescending(v => v.CreatedAt).ThenByDescending(v => v.Id)
            .ToListAsync(cancellationToken);

    public Task<VersaoDoMapaMental?> VersaoAsync(Guid mapaId, Guid versaoId, CancellationToken cancellationToken) =>
        db.VersoesDosMapasMentais.AsNoTracking().SingleOrDefaultAsync(v => v.Id == versaoId && v.MapaId == mapaId, cancellationToken);

    public Task<DateTimeOffset?> UltimaVersaoEmAsync(Guid mapaId, CancellationToken cancellationToken) =>
        db.VersoesDosMapasMentais.Where(v => v.MapaId == mapaId).MaxAsync(v => (DateTimeOffset?)v.CreatedAt, cancellationToken);

    public async Task GuardarVersaoAsync(VersaoDoMapaMental versao, int maximo, CancellationToken cancellationToken)
    {
        var antigas = await db.VersoesDosMapasMentais
            .Where(v => v.MapaId == versao.MapaId)
            .OrderByDescending(v => v.CreatedAt).ThenByDescending(v => v.Id)
            .Skip(maximo - 1)
            .ToListAsync(cancellationToken);
        db.VersoesDosMapasMentais.RemoveRange(antigas);
        db.VersoesDosMapasMentais.Add(versao);
    }

    public async Task<IReadOnlyList<ComentarioDoMapaMental>> ComentariosAsync(Guid mapaId, CancellationToken cancellationToken) =>
        await db.ComentariosDosMapasMentais.AsNoTracking()
            .Where(c => c.MapaId == mapaId)
            .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
            .ToListAsync(cancellationToken);

    public Task<ComentarioDoMapaMental?> ComentarioAsync(Guid mapaId, Guid comentarioId, CancellationToken cancellationToken) =>
        db.ComentariosDosMapasMentais.SingleOrDefaultAsync(c => c.Id == comentarioId && c.MapaId == mapaId, cancellationToken);

    public Task<int> ContarComentariosAsync(Guid mapaId, CancellationToken cancellationToken) =>
        db.ComentariosDosMapasMentais.CountAsync(c => c.MapaId == mapaId, cancellationToken);

    public void Adicionar(ComentarioDoMapaMental comentario) => db.ComentariosDosMapasMentais.Add(comentario);

    public void Remover(ComentarioDoMapaMental comentario) => db.ComentariosDosMapasMentais.Remove(comentario);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
