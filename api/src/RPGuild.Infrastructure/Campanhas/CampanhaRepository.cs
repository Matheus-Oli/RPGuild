using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Taberna;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Conversas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Campanhas;

public sealed class CampanhaRepository(AppDbContext db) : ICampanhaRepository, ICampanhasEmComum, ICampanhasCanceladasRepository
{
    public async Task AdicionarAsync(Campanha campanha, CancellationToken cancellationToken)
    {
        await db.Campanhas.AddAsync(campanha, cancellationToken);

        var chat = Conversa.DaCampanha(campanha.Id, campanha.CreatedAt);
        db.Conversas.Add(chat);
        db.ParticipantesDasConversas.Add(ParticipanteDaConversa.EntrarNaCampanha(chat, campanha.OwnerId, campanha.CreatedAt));
    }

    public async Task AdicionarJogadorAsync(MembroDaCampanha membro, CancellationToken cancellationToken)
    {
        await db.MembrosDeCampanha.AddAsync(membro, cancellationToken);

        if (await db.Conversas.SingleOrDefaultAsync(c => c.CampanhaId == membro.CampaignId, cancellationToken) is { } chat)
        {
            db.ParticipantesDasConversas.Add(ParticipanteDaConversa.EntrarNaCampanha(chat, membro.UserId, membro.JoinedAt));
        }
    }

    public Task<Campanha?> BuscarPorIdAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.Campanhas.SingleOrDefaultAsync(c => c.Id == campanhaId, cancellationToken);

    public Task<bool> EhJogadorAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        db.MembrosDeCampanha.AnyAsync(m => m.CampaignId == campanhaId && m.UserId == userId, cancellationToken);

    public Task<CampanhaGuardada?> BuscarComPessoasAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        BuscarComPessoasAsync(db.Campanhas, campanhaId, cancellationToken);

    public async Task<IReadOnlyList<Campanha>> DoMestreAsync(Guid mestreId, bool canceladas, CancellationToken cancellationToken) =>
        await (canceladas ? Canceladas : db.Campanhas).Where(c => c.OwnerId == mestreId).OrderBy(c => c.Id).ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Campanha>> CanceladasAntesDeAsync(DateTimeOffset limite, CancellationToken cancellationToken) =>
        await Canceladas.Where(c => c.CanceladaEm <= limite).ToListAsync(cancellationToken);

    public Task<CampanhaGuardada?> BuscarCanceladaAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        BuscarComPessoasAsync(Canceladas, campanhaId, cancellationToken);

    public async Task<IReadOnlyList<CampanhaGuardada>> CanceladasDoJogadorAsync(Guid userId, CancellationToken cancellationToken)
    {
        var ids = await Canceladas
            .Where(c => db.MembrosDeCampanha.Any(m => m.CampaignId == c.Id && m.UserId == userId))
            .OrderBy(c => c.CanceladaEm).ThenBy(c => c.Id)
            .Select(c => c.Id)
            .ToListAsync(cancellationToken);
        List<CampanhaGuardada> lista = [];
        foreach (var id in ids)
        {
            if (await BuscarCanceladaAsync(id, cancellationToken) is { } guardada)
            {
                lista.Add(guardada);
            }
        }

        return lista;
    }

    private IQueryable<Campanha> Canceladas => db.Campanhas.IgnoreQueryFilters().Where(c => c.CanceladaEm != null);

    private async Task<CampanhaGuardada?> BuscarComPessoasAsync(
        IQueryable<Campanha> campanhas, Guid campanhaId, CancellationToken cancellationToken)
    {
        var campanha = await (
            from c in campanhas.AsNoTracking()
            where c.Id == campanhaId
            join s in db.SistemasDeJogo on c.SystemId equals s.Id
            join u in db.Users on c.OwnerId equals u.Id
            select new { Campanha = c, Sistema = s, Mestre = new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == c.Id && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath) })
            .SingleOrDefaultAsync(cancellationToken);
        if (campanha is null)
        {
            return null;
        }

        var jogadores = await JogadoresAsync([campanhaId], cancellationToken);
        return new CampanhaGuardada(campanha.Campanha, campanha.Sistema, campanha.Mestre, jogadores.GetValueOrDefault(campanhaId, []));
    }

    public async Task<IReadOnlyList<CampanhaGuardada>> ListarDoUsuarioAsync(Guid userId, CancellationToken cancellationToken)
    {
        // Proteção: a criação grava a campanha e a posição juntas, mas, se uma campanha ficar sem posição na grade,
        // ela vai para o início, as mais novas primeiro.
        var campanhas = await (
            from c in db.Campanhas.AsNoTracking()
            where c.OwnerId == userId || db.MembrosDeCampanha.Any(m => m.CampaignId == c.Id && m.UserId == userId)
            join s in db.SistemasDeJogo on c.SystemId equals s.Id
            join u in db.Users on c.OwnerId equals u.Id
            join p in db.OrdemDasCampanhas.Where(p => p.UserId == userId) on c.Id equals p.CampaignId into posicoes
            from p in posicoes.DefaultIfEmpty()
            orderby p == null ? -1 : p.Posicao, c.CreatedAt descending
            select new { Campanha = c, Sistema = s, Mestre = new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == c.Id && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath) })
            .ToListAsync(cancellationToken);

        var jogadores = await JogadoresAsync([.. campanhas.Select(c => c.Campanha.Id)], cancellationToken);
        return
        [
            .. campanhas.Select(c =>
                new CampanhaGuardada(c.Campanha, c.Sistema, c.Mestre, jogadores.GetValueOrDefault(c.Campanha.Id, []))),
        ];
    }

    public async Task<IReadOnlyDictionary<Guid, int>> ContarAsync(
        Guid userId, IReadOnlyCollection<Guid> amigos, CancellationToken cancellationToken)
    {
        // Quem participa de cada campanha: o mestre e os jogadores.
        var participacoes = db.Campanhas.Select(c => new { CampanhaId = c.Id, UserId = c.OwnerId })
            .Concat(db.MembrosDeCampanha
                .Where(m => db.Campanhas.Any(c => c.Id == m.CampaignId))
                .Select(m => new { CampanhaId = m.CampaignId, m.UserId }));
        var minhas = participacoes.Where(p => p.UserId == userId).Select(p => p.CampanhaId);

        return await participacoes
            .Where(p => amigos.Contains(p.UserId) && minhas.Contains(p.CampanhaId))
            .GroupBy(p => p.UserId)
            .Select(g => new { UserId = g.Key, Total = g.Count() })
            .ToDictionaryAsync(g => g.UserId, g => g.Total, cancellationToken);
    }

    public async Task<IReadOnlyList<CampanhaEmComumResponse>> ListarAsync(
        Guid userId, Guid outro, CancellationToken cancellationToken)
    {
        var participacoes = db.Campanhas.Select(c => new { CampanhaId = c.Id, UserId = c.OwnerId })
            .Concat(db.MembrosDeCampanha.Select(m => new { CampanhaId = m.CampaignId, m.UserId }));
        var minhas = participacoes.Where(p => p.UserId == userId).Select(p => p.CampanhaId);
        var dele = participacoes.Where(p => p.UserId == outro).Select(p => p.CampanhaId);

        return await db.Campanhas
            .Where(c => minhas.Contains(c.Id) && dele.Contains(c.Id))
            .OrderBy(c => c.Nome)
            .ThenBy(c => c.Id)
            .Select(c => new CampanhaEmComumResponse(c.Id, c.Nome))
            .ToListAsync(cancellationToken);
    }

    public Task<FotoNaCampanha?> FotoAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        db.FotosNasCampanhas.SingleOrDefaultAsync(f => f.CampaignId == campanhaId && f.UserId == userId, cancellationToken);

    public async Task<IReadOnlyList<string>> PathsDasFotosAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.FotosNasCampanhas.Where(f => f.CampaignId == campanhaId).Select(f => f.Path).ToListAsync(cancellationToken);

    public void Adicionar(FotoNaCampanha foto) => db.FotosNasCampanhas.Add(foto);

    public void Remover(FotoNaCampanha foto) => db.FotosNasCampanhas.Remove(foto);

    public void Remover(Campanha campanha) => db.Campanhas.Remove(campanha);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);

    // Os jogadores de cada campanha, do que entrou primeiro para o último.
    private async Task<Dictionary<Guid, List<JogadorGuardado>>> JogadoresAsync(
        IReadOnlyCollection<Guid> campanhaIds, CancellationToken cancellationToken)
    {
        var jogadores = await (
            from m in db.MembrosDeCampanha
            where campanhaIds.Contains(m.CampaignId)
            join u in db.Users on m.UserId equals u.Id
            orderby m.JoinedAt, u.Id
            select new { m.CampaignId, Jogador = new JogadorGuardado(new PessoaGuardada(
                    u.Id,
                    u.Nome,
                    u.Nick,
                    db.FotosNasCampanhas.Where(f => f.CampaignId == m.CampaignId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath), m.JoinedAt) })
            .ToListAsync(cancellationToken);

        return jogadores.GroupBy(j => j.CampaignId).ToDictionary(g => g.Key, g => g.Select(j => j.Jogador).ToList());
    }
}
