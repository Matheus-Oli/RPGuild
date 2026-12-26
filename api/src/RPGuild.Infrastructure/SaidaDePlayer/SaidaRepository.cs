using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Campanhas;
using RPGuild.Application.SaidaDePlayer;
using RPGuild.Domain.SaidaDePlayer;
using RPGuild.Infrastructure.Persistence;
using RPGuild.Infrastructure.Persistence.Configurations;

namespace RPGuild.Infrastructure.SaidaDePlayer;

public sealed class SaidaRepository(AppDbContext db) : ISaidaRepository, IPedidosDeSaidaDaCampanha
{
    public async Task AdicionarAsync(PedidoDeSaida pedido, CancellationToken cancellationToken) =>
        await db.PedidosDeSaida.AddAsync(pedido, cancellationToken);

    public Task<PedidoDeSaida?> BuscarAsync(Guid pedidoId, CancellationToken cancellationToken) =>
        db.PedidosDeSaida.SingleOrDefaultAsync(p => p.Id == pedidoId, cancellationToken);

    public Task<PedidoDeSaida?> PendenteAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        db.PedidosDeSaida.SingleOrDefaultAsync(
            p => p.CampaignId == campanhaId && p.UserId == userId && p.Status == StatusDoPedidoDeSaida.Pendente, cancellationToken);

    public async Task<PedidoDeSaidaResponse?> PendenteDoJogadorAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        await db.PedidosDeSaida.AsNoTracking()
            .Where(p => p.CampaignId == campanhaId && p.UserId == userId && p.Status == StatusDoPedidoDeSaida.Pendente)
            .Select(p => new PedidoDeSaidaResponse(p.Id, p.Mensagem, p.CreatedAt))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<PedidoComJogador>> ListarPendentesAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await (
            from p in db.PedidosDeSaida.AsNoTracking()
            where p.CampaignId == campanhaId && p.Status == StatusDoPedidoDeSaida.Pendente
            join u in db.Users on p.UserId equals u.Id
            orderby p.CreatedAt, p.Id
            select new PedidoComJogador(p.Id, new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == campanhaId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath), p.Mensagem, p.CreatedAt))
            .ToListAsync(cancellationToken);

    public async Task<bool> TravarJogadorAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken)
    {
        var linhas = await db.MembrosDeCampanha
            .FromSql($"SELECT * FROM campaign_members WHERE campaign_id = {campanhaId} AND user_id = {userId} FOR UPDATE")
            .AsNoTracking()
            .ToListAsync(cancellationToken);
        return linhas.Count > 0;
    }

    public async Task<string?> TirarJogadorAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken)
    {
        var fotos = db.FotosNasCampanhas.Where(f => f.CampaignId == campanhaId && f.UserId == userId);
        var foto = await fotos.Select(f => f.Path).SingleOrDefaultAsync(cancellationToken);
        await fotos.ExecuteDeleteAsync(cancellationToken);
        await db.OrdemDasCampanhas.Where(p => p.UserId == userId && p.CampaignId == campanhaId).ExecuteDeleteAsync(cancellationToken);
        await db.MembrosDeCampanha.Where(m => m.CampaignId == campanhaId && m.UserId == userId).ExecuteDeleteAsync(cancellationToken);
        await db.ParticipantesDasConversas
            .Where(p => p.UserId == userId && db.Conversas.Any(c => c.Id == p.ConversaId && c.CampanhaId == campanhaId))
            .ExecuteDeleteAsync(cancellationToken);
        return foto;
    }

    public async Task SalvarAlteracoesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: PedidoDeSaidaConfiguration.IndicePendente,
        })
        {
            throw new PedidoDeSaidaPendenteJaExisteException(ex);
        }
    }
}
