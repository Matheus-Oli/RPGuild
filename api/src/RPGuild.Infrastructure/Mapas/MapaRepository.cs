using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Mapas;
using RPGuild.Domain.Mapas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Mapas;

public sealed class MapaRepository(AppDbContext db) : IMapaRepository, IMapaDaCampanha
{
    public Task<MapaDaCampanha?> BuscarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.MapasDeCampanha.AsNoTracking().SingleOrDefaultAsync(m => m.CampaignId == campanhaId, cancellationToken);

    public async Task<MapaDaCampanha> GarantirParaAlterarAsync(Guid campanhaId, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        // Dois PUT ao mesmo tempo no primeiro uso: o ON CONFLICT faz o segundo só esperar a trava.
        await db.Database.ExecuteSqlAsync(
            $"INSERT INTO campaign_maps (campaign_id, enabled, image_path, updated_at) VALUES ({campanhaId}, FALSE, NULL, {agora}) ON CONFLICT (campaign_id) DO NOTHING",
            cancellationToken);
        return (await BuscarParaAlterarAsync(campanhaId, cancellationToken))!;
    }

    public Task<MapaDaCampanha?> BuscarParaAlterarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.MapasDeCampanha
            .FromSql($"SELECT * FROM campaign_maps WHERE campaign_id = {campanhaId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<AlfineteGuardado>> AlfinetesAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await ComFichaEDono(db.AlfinetesNoMapa.AsNoTracking().Where(a => a.CampaignId == campanhaId))
            .ToListAsync(cancellationToken);

    public async Task<AlfineteGuardado> AlfineteAsync(Guid alfineteId, CancellationToken cancellationToken) =>
        await ComFichaEDono(db.AlfinetesNoMapa.AsNoTracking().Where(a => a.Id == alfineteId))
            .SingleAsync(cancellationToken);

    public async Task<FichaNoMapa?> FichaAsync(Guid campanhaId, Guid fichaId, CancellationToken cancellationToken)
    {
        var dono = await db.Fichas
            .Where(f => f.Id == fichaId && f.CampaignId == campanhaId)
            .Select(f => (Guid?)f.OwnerId)
            .SingleOrDefaultAsync(cancellationToken);
        if (dono is null)
        {
            return null;
        }

        var alfinete = await db.AlfinetesNoMapa.SingleOrDefaultAsync(a => a.CharacterId == fichaId, cancellationToken);
        return new FichaNoMapa(fichaId, dono.Value, alfinete);
    }

    public async Task AdicionarAlfineteAsync(AlfineteNoMapa alfinete, CancellationToken cancellationToken) =>
        await db.AlfinetesNoMapa.AddAsync(alfinete, cancellationToken);

    public void RemoverAlfinete(AlfineteNoMapa alfinete) => db.AlfinetesNoMapa.Remove(alfinete);

    public Task RemoverAlfinetesAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.AlfinetesNoMapa.Where(a => a.CampaignId == campanhaId).ExecuteDeleteAsync(cancellationToken);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);

    public Task<string?> ImagemAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.MapasDeCampanha
            .Where(m => m.CampaignId == campanhaId)
            .Select(m => m.ImagemPath)
            .SingleOrDefaultAsync(cancellationToken);

    // Os alfinetes por ordem de colocação (o id é v7), para a ordem não pular entre uma busca e outra.
    private IQueryable<AlfineteGuardado> ComFichaEDono(IQueryable<AlfineteNoMapa> alfinetes) =>
        from a in alfinetes
        join f in db.Fichas on a.CharacterId equals f.Id
        join u in db.Users on f.OwnerId equals u.Id
        orderby a.Id
        select new AlfineteGuardado(a, f.Nome, f.RetratoPath, new PessoaGuardada(
            u.Id,
            u.Nome,
            u.Nick,
            db.FotosNasCampanhas.Where(x => x.CampaignId == a.CampaignId && x.UserId == u.Id).Select(x => x.Path).FirstOrDefault() ?? u.AvatarPath,
            u.CorDoDado));
}
