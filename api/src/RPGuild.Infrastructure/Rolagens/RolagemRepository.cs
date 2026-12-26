using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Rolagens;
using RPGuild.Domain.Rolagens;
using RPGuild.Infrastructure.Persistence;
using RPGuild.Infrastructure.Persistence.Configurations;

namespace RPGuild.Infrastructure.Rolagens;

public sealed class RolagemRepository(AppDbContext db) : IRolagemRepository, IRolagensDaCampanha
{
    private const string EscapeDoLike = "\\";

    public async Task AdicionarAsync(Rolagem rolagem, CancellationToken cancellationToken) =>
        await db.Rolagens.AddAsync(rolagem, cancellationToken);

    public async Task<Rolagem?> ParaAlterarAsync(Guid rolagemId, CancellationToken cancellationToken)
    {
        await db.Database.ExecuteSqlAsync($"SELECT 1 FROM dice_rolls WHERE id = {rolagemId} FOR UPDATE", cancellationToken);
        return await db.Rolagens.SingleOrDefaultAsync(r => r.Id == rolagemId, cancellationToken);
    }

    public Task<PedidoDeTeste?> PedidoAsync(Guid pedidoId, CancellationToken cancellationToken) =>
        db.PedidosDeTeste.AsNoTracking().Include(p => p.Chamados).SingleOrDefaultAsync(p => p.Id == pedidoId, cancellationToken);

    public Task<FichaParaRolar?> FichaAsync(Guid fichaId, CancellationToken cancellationToken) =>
        db.Fichas.AsNoTracking()
            .Where(f => f.Id == fichaId)
            .Join(db.Campanhas, f => f.CampaignId, c => c.Id, (f, c) => new FichaParaRolar(f.Id, f.CampaignId, f.OwnerId, c.OwnerId, f.Nome, f.Dados))
            .SingleOrDefaultAsync(cancellationToken);

    public Task<PessoaGuardada> PessoaAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        db.Users
            .Where(u => u.Id == userId)
            .Select(u => new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == campanhaId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath,
                u.CorDoDado))
            .SingleAsync(cancellationToken);

    public async Task<IReadOnlyList<RolagemGuardada>> ListarAsync(
        FiltroDeRolagens filtro, CursorDeRolagens? apos, int quantidade, CancellationToken cancellationToken)
    {
        var consulta = db.Rolagens.AsNoTracking().Where(r => r.CreatedAt >= filtro.Desde);
        if (filtro.Ate is { } ate)
        {
            consulta = consulta.Where(r => r.CreatedAt < ate);
        }

        if (filtro.CampanhaId is { } campanhaId)
        {
            consulta = consulta.Where(r => r.CampaignId == campanhaId);
        }

        if (filtro.FichaId is { } fichaId)
        {
            consulta = consulta.Where(r => r.CharacterId == fichaId);
        }

        if (filtro.AutorId is { } autorId)
        {
            consulta = consulta.Where(r => r.UserId == autorId);
        }

        if (filtro.Livre is { } livre)
        {
            consulta = livre ? consulta.Where(r => r.CharacterId == null) : consulta.Where(r => r.CharacterId != null);
        }

        if (filtro.Teste is { } teste)
        {
            // Sem a extensão unaccent no banco: o ILIKE ignora só maiúsculas e minúsculas.
            var padrao = $"%{EscaparLike(teste)}%";
            consulta = consulta.Where(r => r.Descricao != null && EF.Functions.ILike(r.Descricao, padrao, EscapeDoLike));
        }

        if (apos is not null)
        {
            // Mesma ordem da lista (created_at desc, id): o que vem depois do último item da página anterior.
            var (criadoEm, id) = (apos.CriadoEm, apos.Id);
            consulta = consulta.Where(r => r.CreatedAt < criadoEm || (r.CreatedAt == criadoEm && r.Id > id));
        }

        var linhas = await consulta
            .Join(
                db.Users,
                r => r.UserId,
                u => u.Id,
                (r, u) => new
                {
                    Rolagem = r,
                    u.Nome,
                    u.Nick,
                    AvatarPath = db.FotosNasCampanhas.Where(f => f.CampaignId == r.CampaignId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath,
                })
            .OrderByDescending(l => l.Rolagem.CreatedAt)
            .ThenBy(l => l.Rolagem.Id)
            .Take(quantidade)
            .ToListAsync(cancellationToken);

        return [.. linhas.Select(l => new RolagemGuardada(l.Rolagem, new PessoaGuardada(l.Rolagem.UserId, l.Nome, l.Nick, l.AvatarPath)))];
    }

    public Task<int> ApagarCriadasAntesDeAsync(DateTimeOffset limite, int lote, CancellationToken cancellationToken)
    {
        var doLote = db.Rolagens.Where(r => r.CreatedAt < limite).OrderBy(r => r.CreatedAt).Take(lote).Select(r => r.Id);
        return db.Rolagens.Where(r => doLote.Contains(r.Id)).ExecuteDeleteAsync(cancellationToken);
    }

    public async Task TravarEsperaAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken)
    {
        var chave = $"bandeja:{campanhaId}:{userId}";
        await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(hashtextextended({chave}, 0))", cancellationToken);
    }

    public Task<DateTimeOffset?> UltimaDeBandejaAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        db.Rolagens
            .Where(r => r.CampaignId == campanhaId && r.UserId == userId && r.Origem == OrigemDaRolagem.Bandeja)
            .MaxAsync(r => (DateTimeOffset?)r.CreatedAt, cancellationToken);

    public async Task<IReadOnlyDictionary<Guid, UltimaRolagemResponse>> UltimasPublicasAsync(
        Guid campanhaId, DateTimeOffset desde, CancellationToken cancellationToken)
    {
        var ultimas = await db.Rolagens.AsNoTracking()
            .Where(r => r.CampaignId == campanhaId && r.Visibilidade == VisibilidadeDaRolagem.Publica && r.CreatedAt >= desde)
            .GroupBy(r => r.UserId)
            .Select(g => g
                .OrderByDescending(r => r.CreatedAt)
                .ThenBy(r => r.Id)
                .Select(r => new { r.UserId, r.Descricao, r.Formula, r.Total, r.CreatedAt })
                .First())
            .ToListAsync(cancellationToken);

        return ultimas.ToDictionary(u => u.UserId, u => new UltimaRolagemResponse(u.Descricao ?? u.Formula, u.Total, u.CreatedAt));
    }

    public async Task<IReadOnlyList<PessoaGuardada>> PessoasAsync(
        Guid campanhaId, IReadOnlyCollection<Guid> userIds, CancellationToken cancellationToken) =>
        await db.Users
            .Where(u => userIds.Contains(u.Id))
            .OrderBy(u => u.Nome)
            .ThenBy(u => u.Id)
            .Select(u => new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == campanhaId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath))
            .ToListAsync(cancellationToken);

    public async Task AdicionarAsync(PedidoDeTeste pedido, CancellationToken cancellationToken) =>
        await db.PedidosDeTeste.AddAsync(pedido, cancellationToken);

    public async Task<PedidoDeTeste?> PedidoParaAlterarAsync(Guid pedidoId, CancellationToken cancellationToken)
    {
        await db.Database.ExecuteSqlAsync($"SELECT 1 FROM roll_requests WHERE id = {pedidoId} FOR UPDATE", cancellationToken);
        return await db.PedidosDeTeste.Include(p => p.Chamados).SingleOrDefaultAsync(p => p.Id == pedidoId, cancellationToken);
    }

    public async Task<PedidoDeTeste?> PedidoAbertoAsync(Guid campanhaId, bool travar, CancellationToken cancellationToken)
    {
        if (travar)
        {
            await db.Database.ExecuteSqlAsync(
                $"SELECT 1 FROM roll_requests WHERE campaign_id = {campanhaId} AND status = 'aberto' FOR UPDATE", cancellationToken);
        }

        return await db.PedidosDeTeste
            .Include(p => p.Chamados)
            .SingleOrDefaultAsync(p => p.CampaignId == campanhaId && p.Status == StatusDoPedido.Aberto, cancellationToken);
    }

    public async Task<PedidoGuardado> GuardadoAsync(PedidoDeTeste pedido, CancellationToken cancellationToken) =>
        (await ComPessoasETotaisAsync([pedido], cancellationToken))[0];

    public async Task<IReadOnlyList<PedidoGuardado>> EncerradosAsync(
        Guid campanhaId, DateTimeOffset desde, int quantidade, CancellationToken cancellationToken)
    {
        var pedidos = await db.PedidosDeTeste.AsNoTracking()
            .Include(p => p.Chamados)
            .Where(p => p.CampaignId == campanhaId && p.Status == StatusDoPedido.Encerrado && p.EncerradoEm >= desde)
            .OrderByDescending(p => p.EncerradoEm)
            .ThenBy(p => p.Id)
            .Take(quantidade)
            .ToListAsync(cancellationToken);
        return await ComPessoasETotaisAsync(pedidos, cancellationToken);
    }

    public Task<int> ApagarPedidosCriadosAntesDeAsync(DateTimeOffset limite, int lote, CancellationToken cancellationToken)
    {
        var doLote = db.PedidosDeTeste.Where(p => p.CreatedAt < limite).OrderBy(p => p.CreatedAt).Take(lote).Select(p => p.Id);
        return db.PedidosDeTeste.Where(p => doLote.Contains(p.Id)).ExecuteDeleteAsync(cancellationToken);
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
            ConstraintName: PedidoDeTesteConfiguration.IndiceAberto,
        })
        {
            throw new PedidoAbertoJaExisteException(ex);
        }
    }

    // Os pedidos são todos da mesma campanha.
    private async Task<IReadOnlyList<PedidoGuardado>> ComPessoasETotaisAsync(
        IReadOnlyList<PedidoDeTeste> pedidos, CancellationToken cancellationToken)
    {
        if (pedidos.Count == 0)
        {
            return [];
        }

        var userIds = pedidos.SelectMany(p => p.Chamados.Select(c => c.UserId)).ToHashSet();
        var rolagemIds = pedidos.SelectMany(p => p.Chamados.Select(c => c.RollId)).OfType<Guid>().ToHashSet();
        var pessoas = (await PessoasAsync(pedidos[0].CampaignId, userIds, cancellationToken)).ToDictionary(p => p.Id);
        var totais = await db.Rolagens
            .Where(r => rolagemIds.Contains(r.Id))
            .ToDictionaryAsync(r => r.Id, r => new TotalDoChamado(r.Total, r.Visibilidade, r.ReveladaEm != null, r.Teste, r.PersonagemNome), cancellationToken);
        return [.. pedidos.Select(p => new PedidoGuardado(p, pessoas, totais))];
    }

    private static string EscaparLike(string texto) =>
        texto.Replace(EscapeDoLike, EscapeDoLike + EscapeDoLike).Replace("%", EscapeDoLike + "%").Replace("_", EscapeDoLike + "_");
}
