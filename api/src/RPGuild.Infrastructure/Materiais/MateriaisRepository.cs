using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Materiais;
using RPGuild.Domain.Materiais;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Materiais;

public sealed class MateriaisRepository(AppDbContext db) : IMateriaisRepository
{
    public async Task<IReadOnlyList<MaterialDaCampanha>> EstoqueAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.MateriaisDeCampanha.AsNoTracking()
            .Where(m => m.CampaignId == campanhaId)
            .OrderBy(m => m.Nome).ThenBy(m => m.Id)
            .ToListAsync(cancellationToken);

    public Task<MaterialDaCampanha?> BuscarParaAlterarAsync(Guid campanhaId, Guid materialId, CancellationToken cancellationToken) =>
        db.MateriaisDeCampanha
            .FromSql($"SELECT * FROM campaign_materials WHERE id = {materialId} AND campaign_id = {campanhaId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<MaterialDaCampanha?> IgualParaAlterarAsync(
        Guid campanhaId, string nome, int valorUnitario, CancellationToken cancellationToken) =>
        (await db.MateriaisDeCampanha
            .FromSql($"SELECT * FROM campaign_materials WHERE campaign_id = {campanhaId} AND unit_value = {valorUnitario} AND lower(name) = lower({nome}) FOR UPDATE")
            .ToListAsync(cancellationToken))
        .FirstOrDefault();

    public Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.MateriaisDeCampanha.CountAsync(m => m.CampaignId == campanhaId, cancellationToken);

    public async Task AdicionarAsync(MaterialDaCampanha material, CancellationToken cancellationToken) =>
        await db.MateriaisDeCampanha.AddAsync(material, cancellationToken);

    public void Remover(MaterialDaCampanha material) => db.MateriaisDeCampanha.Remove(material);

    public async Task<IReadOnlyList<PedidoDaLista>> PedidosAsync(
        Guid campanhaId, Guid? donoId, int limite, CancellationToken cancellationToken) =>
        await (
            from p in db.PedidosDeFabricacao.AsNoTracking()
            where p.CampaignId == campanhaId && (donoId == null || p.RequesterId == donoId)
            join f in db.Fichas on p.CharacterId equals f.Id
            join u in db.Users on p.RequesterId equals u.Id
            orderby p.CreatedAt descending
            select new PedidoDaLista(p, f.Nome, u.Nome))
            .Take(limite)
            .ToListAsync(cancellationToken);

    public Task<PedidoDeFabricacao?> BuscarPedidoParaAlterarAsync(Guid campanhaId, Guid pedidoId, CancellationToken cancellationToken) =>
        db.PedidosDeFabricacao
            .FromSql($"SELECT * FROM crafting_requests WHERE id = {pedidoId} AND campaign_id = {campanhaId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

    public Task<int> PendentesDaFichaAsync(Guid fichaId, CancellationToken cancellationToken) =>
        db.PedidosDeFabricacao.CountAsync(
            p => p.CharacterId == fichaId && p.Status == PedidoDeFabricacao.Pendente, cancellationToken);

    public async Task AdicionarPedidoAsync(PedidoDeFabricacao pedido, CancellationToken cancellationToken) =>
        await db.PedidosDeFabricacao.AddAsync(pedido, cancellationToken);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}
