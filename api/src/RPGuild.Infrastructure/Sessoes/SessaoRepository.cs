using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Sessoes;
using RPGuild.Domain.Sessoes;
using RPGuild.Infrastructure.Persistence;
using RPGuild.Infrastructure.Persistence.Configurations;

namespace RPGuild.Infrastructure.Sessoes;

public sealed class SessaoRepository(AppDbContext db) : ISessaoRepository, ISessoesDaCampanha
{
    // A maior duração possível: uma sessão que começa até esse tanto antes de um instante ainda pode estar acontecendo
    // nele. As consultas por intervalo filtram o início no banco com essa folga e a sobreposição exata em memória.
    private static readonly TimeSpan FolgaDaDuracao = TimeSpan.FromMinutes(RegrasDeSessao.DuracaoMaxima);

    public async Task AdicionarAsync(Sessao sessao, CancellationToken cancellationToken) =>
        await db.Sessoes.AddAsync(sessao, cancellationToken);

    public async Task AdicionarConviteAsync(ConviteDeSessao convite, CancellationToken cancellationToken) =>
        await db.ConvitesDeSessao.AddAsync(convite, cancellationToken);

    public void RemoverConvite(ConviteDeSessao convite) => db.ConvitesDeSessao.Remove(convite);

    public async Task<SessaoGuardada?> BuscarAsync(Guid sessaoId, CancellationToken cancellationToken)
    {
        var sessao = await db.Sessoes.SingleOrDefaultAsync(s => s.Id == sessaoId, cancellationToken);
        return sessao is null ? null : (await ComPessoasAsync([sessao], rastreados: true, cancellationToken)).SingleOrDefault();
    }

    public async Task<IReadOnlyList<SessaoGuardada>> ListarDaCampanhaAsync(
        Guid campanhaId, DateTimeOffset agora, bool futuras, CancellationToken cancellationToken)
    {
        var agendadas = db.Sessoes.AsNoTracking().Where(s => s.CampaignId == campanhaId && s.Status == StatusDaSessao.Agendada);
        var desde = agora - FolgaDaDuracao;
        var candidatas = futuras
            ? await agendadas.Where(s => s.Inicio > desde).ToListAsync(cancellationToken)
            : await agendadas.Where(s => s.Inicio < agora).ToListAsync(cancellationToken);

        var lista = futuras
            ? candidatas.Where(s => !s.JaPassou(agora)).OrderBy(s => s.Inicio).ThenBy(s => s.Id)
            : candidatas.Where(s => s.JaPassou(agora)).OrderByDescending(s => s.Inicio).ThenByDescending(s => s.Id);
        return await ComPessoasAsync([.. lista], rastreados: false, cancellationToken);
    }

    public async Task<IReadOnlyList<SessaoGuardada>> AgendaAsync(
        Guid userId, DateTimeOffset de, DateTimeOffset ate, CancellationToken cancellationToken)
    {
        var desde = de - FolgaDaDuracao;
        var candidatas = await (
            from s in db.Sessoes.AsNoTracking()
            where s.Status == StatusDaSessao.Agendada && s.Inicio < ate && s.Inicio > desde
            join c in db.Campanhas on s.CampaignId equals c.Id
            where c.OwnerId == userId || db.ConvitesDeSessao.Any(i => i.SessionId == s.Id && i.UserId == userId)
            select s)
            .ToListAsync(cancellationToken);

        var lista = candidatas.Where(s => s.Fim > de).OrderBy(s => s.Inicio).ThenBy(s => s.Id);
        return await ComPessoasAsync([.. lista], rastreados: false, cancellationToken);
    }

    public async Task<IReadOnlyList<SessaoNaAgenda>> CompromissosAsync(
        Guid userId, DateTimeOffset de, DateTimeOffset ate, CancellationToken cancellationToken)
    {
        var desde = de - FolgaDaDuracao;
        return await (
            from s in db.Sessoes.AsNoTracking()
            where s.Status == StatusDaSessao.Agendada && s.Inicio < ate && s.Inicio > desde
            join c in db.Campanhas on s.CampaignId equals c.Id
            where c.OwnerId == userId
                || db.ConvitesDeSessao.Any(i => i.SessionId == s.Id && i.UserId == userId && i.Status != RespostaDaSessao.NaoVou)
            select new SessaoNaAgenda(s.Id, s.Titulo, c.Id, c.Nome, s.Inicio, s.DuracaoMin))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyDictionary<Guid, ProximaSessaoGuardada>> ProximasAsync(
        IReadOnlyCollection<Guid> campanhaIds, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        if (campanhaIds.Count == 0)
        {
            return new Dictionary<Guid, ProximaSessaoGuardada>();
        }

        var desde = agora - FolgaDaDuracao;
        var candidatas = await db.Sessoes.AsNoTracking()
            .Where(s => campanhaIds.Contains(s.CampaignId) && s.Status == StatusDaSessao.Agendada && s.Inicio > desde)
            .Select(s => new ProximaSessaoGuardada(s.Id, s.CampaignId, s.Titulo, s.Inicio, s.DuracaoMin))
            .ToListAsync(cancellationToken);

        return candidatas
            .Where(s => s.Fim > agora)
            .GroupBy(s => s.CampanhaId)
            .ToDictionary(g => g.Key, g => g.OrderBy(s => s.Inicio).ThenBy(s => s.Id).First());
    }

    public async Task<IReadOnlyList<ConvidadoComResposta>> ConvidadosAsync(Guid sessaoId, CancellationToken cancellationToken) =>
        await (
            from i in db.ConvitesDeSessao.AsNoTracking()
            where i.SessionId == sessaoId
            join s in db.Sessoes on i.SessionId equals s.Id
            join u in db.Users on i.UserId equals u.Id
            orderby u.Nome, u.Id
            select new ConvidadoComResposta(new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == s.CampaignId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath), i.Status))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<SessaoJogada>> JogadasAsync(Guid campanhaId, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        var candidatas = await db.Sessoes.AsNoTracking()
            .Where(s => s.CampaignId == campanhaId && s.Status == StatusDaSessao.Agendada && s.Inicio < agora)
            .ToListAsync(cancellationToken);

        return
        [
            .. candidatas
                .Where(s => s.JaPassou(agora))
                .OrderByDescending(s => s.Inicio)
                .ThenByDescending(s => s.Id)
                .Select(s => new SessaoJogada(s.Id, s.Titulo, s.Inicio, s.DuracaoMin, s.Resumo)),
        ];
    }

    public async Task<IReadOnlyDictionary<Guid, PresencaResponse>> PresencasAsync(
        Guid campanhaId, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        var convites = await (
            from s in db.Sessoes.AsNoTracking()
            where s.CampaignId == campanhaId && s.Status == StatusDaSessao.Agendada && s.Inicio < agora
            join i in db.ConvitesDeSessao on s.Id equals i.SessionId
            select new { s.Inicio, s.DuracaoMin, i.UserId, i.Status })
            .ToListAsync(cancellationToken);

        return convites
            .Where(c => c.Inicio.AddMinutes(c.DuracaoMin) <= agora)
            .GroupBy(c => c.UserId)
            .ToDictionary(g => g.Key, g => new PresencaResponse(Foi: g.Count(c => c.Status == RespostaDaSessao.Vou), Total: g.Count()));
    }

    public async Task<IReadOnlyList<Sessao>> FuturasDoConvidadoAsync(
        Guid campanhaId, Guid userId, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        var desde = agora - FolgaDaDuracao;
        var candidatas = await db.Sessoes.AsNoTracking()
            .Where(s => s.CampaignId == campanhaId && s.Status == StatusDaSessao.Agendada && s.Inicio > desde)
            .Where(s => db.ConvitesDeSessao.Any(i => i.SessionId == s.Id && i.UserId == userId))
            .ToListAsync(cancellationToken);

        return [.. candidatas.Where(s => !s.JaPassou(agora)).OrderBy(s => s.Inicio).ThenBy(s => s.Id)];
    }

    public async Task RemoverConvitesAsync(IReadOnlyCollection<Guid> sessaoIds, Guid userId, CancellationToken cancellationToken) =>
        await db.ConvitesDeSessao
            .Where(i => i.UserId == userId && sessaoIds.Contains(i.SessionId))
            .ExecuteDeleteAsync(cancellationToken);

    public async Task RemoverTodosOsConvitesAsync(Guid userId, CancellationToken cancellationToken) =>
        await db.ConvitesDeSessao.Where(i => i.UserId == userId).ExecuteDeleteAsync(cancellationToken);

    public async Task SalvarAlteracoesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException ex)
        {
            // Um convite que ia ser alterado ou removido já tinha saído da lista.
            throw new SessaoMudouAoMesmoTempoException(ex);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: ConviteDeSessaoConfiguration.ChavePrimaria,
        })
        {
            throw new SessaoMudouAoMesmoTempoException(ex);
        }
    }

    // A campanha, o mestre e os convidados (por nome) de cada sessão, em três consultas para a lista toda.
    private async Task<IReadOnlyList<SessaoGuardada>> ComPessoasAsync(
        IReadOnlyList<Sessao> sessoes, bool rastreados, CancellationToken cancellationToken)
    {
        if (sessoes.Count == 0)
        {
            return [];
        }

        var campanhaIds = sessoes.Select(s => s.CampaignId).Distinct().ToList();
        var campanhas = await (
            from c in db.Campanhas.AsNoTracking()
            where campanhaIds.Contains(c.Id)
            join u in db.Users on c.OwnerId equals u.Id
            select new
            {
                c.Id,
                c.Nome,
                Mestre = new PessoaGuardada(
                    u.Id,
                    u.Nome,
                    u.Nick,
                    db.FotosNasCampanhas.Where(f => f.CampaignId == c.Id && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath),
            })
            .ToDictionaryAsync(c => c.Id, cancellationToken);

        var sessaoIds = sessoes.Select(s => s.Id).ToList();
        var convites = rastreados ? db.ConvitesDeSessao : db.ConvitesDeSessao.AsNoTracking();
        var convidados = await (
            from i in convites
            where sessaoIds.Contains(i.SessionId)
            join s in db.Sessoes on i.SessionId equals s.Id
            join u in db.Users on i.UserId equals u.Id
            orderby u.Nome, u.Id
            select new ConvidadoGuardado(i, new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == s.CampaignId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath)))
            .ToListAsync(cancellationToken);
        var porSessao = convidados.GroupBy(c => c.Convite.SessionId).ToDictionary(g => g.Key, g => g.ToList());

        return
        [
            // A de uma campanha cancelada não aparece.
            .. sessoes.Where(s => campanhas.ContainsKey(s.CampaignId)).Select(s => new SessaoGuardada(
                s, campanhas[s.CampaignId].Nome, campanhas[s.CampaignId].Mestre, porSessao.GetValueOrDefault(s.Id, []))),
        ];
    }
}
