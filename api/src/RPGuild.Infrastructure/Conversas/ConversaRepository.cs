using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Conversas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Taberna;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Conversas;
using RPGuild.Domain.Taberna;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Conversas;

public sealed class ConversaRepository(AppDbContext db) : IConversaRepository
{
    public async Task<IReadOnlyList<ConversaDaLista>> ListarAsync(Guid userId, Guid? conversaId, CancellationToken cancellationToken)
    {
        var minhas = await (
            from p in db.ParticipantesDasConversas
            where p.UserId == userId && (conversaId == null || p.ConversaId == conversaId)
            join c in db.Conversas on p.ConversaId equals c.Id
            join campanha in db.Campanhas on c.CampanhaId equals (Guid?)campanha.Id into campanhas
            from campanha in campanhas.DefaultIfEmpty()
            where c.CampanhaId == null || campanha != null
            where conversaId != null || (c.ChaveDoPar == null && c.CampanhaId == null) || db.MensagensDasConversas.Any(m => m.ConversaId == c.Id)
            orderby c.AtividadeEm descending, c.Id descending
            select new
            {
                Conversa = c,
                Eu = p,
                Campanha = campanha,
                Ultima = db.MensagensDasConversas
                    .Where(m => m.ConversaId == c.Id && m.CreatedAt >= p.EntrouEm)
                    .OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id)
                    .FirstOrDefault(),
                NaoLidas = db.MensagensDasConversas.Count(m =>
                    m.ConversaId == c.Id
                    && m.CreatedAt >= p.EntrouEm
                    && (p.LidaAte == null || m.CreatedAt > p.LidaAte)
                    && m.AutorId != userId
                    && m.Tipo == TipoDaMensagem.Texto
                    && m.ApagadaEm == null),
                Mencionada = db.MensagensDasConversas.Any(m =>
                    m.ConversaId == c.Id
                    && m.CreatedAt >= p.EntrouEm
                    && (p.LidaAte == null || m.CreatedAt > p.LidaAte)
                    && m.Mencionados.Contains(userId)
                    && m.AutorId != userId),
            })
            .AsNoTracking()
            .ToListAsync(cancellationToken);
        // As regras da mesa são um JSON convertido: o filtro do chat desligado é aqui, e não no banco.
        minhas.RemoveAll(c => c.Campanha is not null && c.Campanha.OpcoesDeRegras.TemRegra(OpcoesDeRegras.SemChat));
        if (minhas.Count == 0)
        {
            return [];
        }

        var ids = minhas.Select(c => c.Conversa.Id).ToList();
        var membros = (await (
            from p in db.ParticipantesDasConversas
            where ids.Contains(p.ConversaId)
            join c in db.Conversas on p.ConversaId equals c.Id
            join u in db.Users on p.UserId equals u.Id
            orderby p.EntrouEm, p.UserId
            select new
            {
                p.ConversaId,
                Membro = new MembroDaLista(new PessoaDaLista(
                    u.Id,
                    u.Nome,
                    u.Nick,
                    db.FotosNasCampanhas.Where(f => f.CampaignId == c.CampanhaId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath), p.LidaAte),
            })
            .ToListAsync(cancellationToken))
            .ToLookup(m => m.ConversaId, m => m.Membro);

        // O autor da última pode já ter saído do grupo.
        var autores = minhas.Where(c => c.Ultima is not null).Select(c => c.Ultima!.AutorId).Distinct().ToList();
        var pessoas = await db.Users
            .Where(u => autores.Contains(u.Id))
            .Select(u => new PessoaDaLista(u.Id, u.Nome, u.Nick, u.AvatarPath))
            .ToDictionaryAsync(p => p.Id, cancellationToken);
        var campanhaIds = minhas.Where(c => c.Ultima is not null).Select(c => c.Conversa.CampanhaId).OfType<Guid>().ToList();
        var fotos = await db.FotosNasCampanhas.AsNoTracking()
            .Where(f => campanhaIds.Contains(f.CampaignId) && autores.Contains(f.UserId))
            .ToDictionaryAsync(f => ((Guid?)f.CampaignId, f.UserId), f => f.Path, cancellationToken);

        var outros = minhas.Where(c => c.Conversa.ChaveDoPar is not null)
            .SelectMany(c => membros[c.Conversa.Id].Select(m => m.Pessoa.Id))
            .Where(id => id != userId)
            .ToList();
        var amigos = await AmigosEntreAsync(userId, outros, cancellationToken);

        return
        [
            .. minhas.Select(c => new ConversaDaLista(
                c.Conversa,
                c.Eu,
                [.. membros[c.Conversa.Id]],
                c.Ultima is not null && pessoas.TryGetValue(c.Ultima.AutorId, out var autor) ? new MensagemDaLista(
                        c.Ultima, autor with { AvatarPath = fotos.GetValueOrDefault((c.Conversa.CampanhaId, autor.Id)) ?? autor.AvatarPath }) : null,
                c.NaoLidas,
                c.Mencionada,
                c.Conversa.ChaveDoPar is not null && membros[c.Conversa.Id].Any(m => amigos.Contains(m.Pessoa.Id)),
                c.Campanha?.Nome)),
        ];
    }

    public Task<Conversa?> BuscarAsync(Guid conversaId, Guid userId, CancellationToken cancellationToken) =>
        db.Conversas.SingleOrDefaultAsync(
            c => c.Id == conversaId
                && (c.CampanhaId == null || db.Campanhas.Any(x => x.Id == c.CampanhaId))
                && db.ParticipantesDasConversas.Any(p => p.ConversaId == c.Id && p.UserId == userId), cancellationToken);

    public Task<Conversa?> BuscarDoParAsync(Guid a, Guid b, CancellationToken cancellationToken)
    {
        var chave = Conversa.ChaveDe(a, b);
        return db.Conversas.SingleOrDefaultAsync(c => c.ChaveDoPar == chave, cancellationToken);
    }

    public Task<Conversa?> BuscarDaCampanhaAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.Conversas.SingleOrDefaultAsync(c => c.CampanhaId == campanhaId, cancellationToken);

    public async Task<bool> ChatLigadoAsync(Guid campanhaId, CancellationToken cancellationToken)
    {
        var regras = await db.Campanhas.Where(c => c.Id == campanhaId).Select(c => c.OpcoesDeRegras).SingleOrDefaultAsync(cancellationToken);
        return regras is not null && !regras.TemRegra(OpcoesDeRegras.SemChat);
    }

    public async Task<IReadOnlyList<ParticipanteDaConversa>> ParticipantesAsync(Guid conversaId, CancellationToken cancellationToken) =>
        await db.ParticipantesDasConversas
            .Where(p => p.ConversaId == conversaId)
            .OrderBy(p => p.EntrouEm).ThenBy(p => p.UserId)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<MensagemDaLista>> MensagensAsync(
        Guid conversaId, DateTimeOffset desde, CursorDeNotificacoes? apos, int quantidade, CancellationToken cancellationToken)
    {
        var pagina = Desde(conversaId, desde, apos).OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id).Take(quantidade);
        return await MaisNovasPrimeiroAsync(pagina, cancellationToken);
    }

    public Task<int> ContarAsync(Guid conversaId, DateTimeOffset desde, CursorDeNotificacoes? apos, CancellationToken cancellationToken) =>
        Desde(conversaId, desde, apos).CountAsync(cancellationToken);

    public async Task<IReadOnlyList<MensagemDaLista>> ProcurarAsync(
        Guid conversaId,
        DateTimeOffset desde,
        string padrao,
        CursorDeNotificacoes? apos,
        int quantidade,
        CancellationToken cancellationToken)
    {
        var achadas = Desde(conversaId, desde, apos)
            .Where(m => m.Tipo == TipoDaMensagem.Texto && m.ApagadaEm == null && Regex.IsMatch(m.Texto, padrao, RegexOptions.IgnoreCase))
            .OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id)
            .Take(quantidade);
        return await MaisNovasPrimeiroAsync(achadas, cancellationToken);
    }

    public async Task<IReadOnlyList<MensagemDaLista>> FixadasAsync(
        Guid conversaId, DateTimeOffset desde, CancellationToken cancellationToken) =>
    [
        .. (await ComAutor(db.MensagensDasConversas.Where(m => m.ConversaId == conversaId && m.FixadaEm != null && m.CreatedAt >= desde))
            .AsNoTracking()
            .ToListAsync(cancellationToken))
            .OrderByDescending(m => m.Mensagem.FixadaEm),
    ];

    public Task<int> ContarFixadasAsync(Guid conversaId, CancellationToken cancellationToken) =>
        db.MensagensDasConversas.CountAsync(m => m.ConversaId == conversaId && m.FixadaEm != null, cancellationToken);

    public Task<MensagemDaLista?> BuscarComAutorAsync(Guid conversaId, Guid mensagemId, CancellationToken cancellationToken) =>
        ComAutor(db.MensagensDasConversas.Where(m => m.Id == mensagemId && m.ConversaId == conversaId)).SingleOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<MensagemDaLista>> MensagensPorIdAsync(IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken) =>
        await ComAutor(db.MensagensDasConversas.Where(m => ids.Contains(m.Id))).AsNoTracking().ToListAsync(cancellationToken);

    private IQueryable<MensagemDaConversa> Desde(Guid conversaId, DateTimeOffset desde, CursorDeNotificacoes? apos)
    {
        var consulta = db.MensagensDasConversas.Where(m => m.ConversaId == conversaId && m.CreatedAt >= desde);
        if (apos is null)
        {
            return consulta;
        }

        var (criadaEm, id) = (apos.CriadoEm, apos.Id);
        return consulta.Where(m => m.CreatedAt < criadaEm || (m.CreatedAt == criadaEm && m.Id < id));
    }

    // O join com o autor não garante a ordem da página: ela é refeita aqui.
    private async Task<IReadOnlyList<MensagemDaLista>> MaisNovasPrimeiroAsync(
        IQueryable<MensagemDaConversa> pagina, CancellationToken cancellationToken) =>
    [
        .. (await ComAutor(pagina).AsNoTracking().ToListAsync(cancellationToken))
            .OrderByDescending(m => m.Mensagem.CreatedAt)
            .ThenByDescending(m => m.Mensagem.Id),
    ];

    private IQueryable<MensagemDaLista> ComAutor(IQueryable<MensagemDaConversa> mensagens) =>
        from m in mensagens
        join c in db.Conversas on m.ConversaId equals c.Id
        join u in db.Users on m.AutorId equals u.Id
        select new MensagemDaLista(
            m,
            new PessoaDaLista(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == c.CampanhaId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath),
            new DadoEBandeja(u.CorDoDado, u.CorDaBandeja));

    public async Task<IReadOnlyList<ReacaoDaLista>> ReacoesAsync(IReadOnlyCollection<Guid> mensagemIds, CancellationToken cancellationToken) =>
        await (
            from r in db.ReacoesDasMensagens
            where mensagemIds.Contains(r.MensagemId)
            join m in db.MensagensDasConversas on r.MensagemId equals m.Id
            join c in db.Conversas on m.ConversaId equals c.Id
            join u in db.Users on r.UserId equals u.Id
            orderby r.CreatedAt, r.UserId
            select new ReacaoDaLista(r.MensagemId, r.Emoji, new PessoaDaLista(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == c.CampanhaId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath)))
            .ToListAsync(cancellationToken);

    public Task<ReacaoDaMensagem?> BuscarReacaoAsync(Guid mensagemId, Guid userId, CancellationToken cancellationToken) =>
        db.ReacoesDasMensagens.SingleOrDefaultAsync(r => r.MensagemId == mensagemId && r.UserId == userId, cancellationToken);

    public async Task ApagarReacoesAsync(Guid mensagemId, CancellationToken cancellationToken)
    {
        await db.ReacoesDasMensagens.Where(r => r.MensagemId == mensagemId).ExecuteDeleteAsync(cancellationToken);
        await db.VotosNasEnquetes.Where(v => v.MensagemId == mensagemId).ExecuteDeleteAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<VotoDaLista>> VotosAsync(IReadOnlyCollection<Guid> mensagemIds, CancellationToken cancellationToken) =>
        await (
            from v in db.VotosNasEnquetes
            where mensagemIds.Contains(v.MensagemId)
            join m in db.MensagensDasConversas on v.MensagemId equals m.Id
            join p in db.ParticipantesDasConversas on new { m.ConversaId, v.UserId } equals new { p.ConversaId, p.UserId }
            join u in db.Users on v.UserId equals u.Id
            orderby v.CreatedAt, v.UserId
            select new VotoDaLista(v.MensagemId, v.Opcao, v.Resposta, u.Id, u.Nome))
            .ToListAsync(cancellationToken);

    public Task<VotoNaEnquete?> BuscarVotoAsync(Guid mensagemId, Guid userId, int opcao, CancellationToken cancellationToken) =>
        db.VotosNasEnquetes.SingleOrDefaultAsync(
            v => v.MensagemId == mensagemId && v.UserId == userId && v.Opcao == opcao, cancellationToken);

    public async Task<IReadOnlyList<Guid>> MencionadosAsync(
        Guid conversaId, IReadOnlyCollection<string> nicks, CancellationToken cancellationToken) =>
        nicks.Count == 0
            ? []
            : await (
                from p in db.ParticipantesDasConversas
                where p.ConversaId == conversaId
                join u in db.Users on p.UserId equals u.Id
                where nicks.Contains(u.Nick.ToLower())
                select u.Id)
                .ToListAsync(cancellationToken);

    public async Task<IReadOnlyDictionary<Guid, string>> ApelidosDadosAAsync(
        Guid userId, IReadOnlyCollection<Guid> por, CancellationToken cancellationToken)
    {
        var amizades = await db.Amizades
            .AsNoTracking()
            .Where(a => a.Status == StatusDaAmizade.Aceita
                && ((a.RequesterId == userId && por.Contains(a.AddresseeId)) || (a.AddresseeId == userId && por.Contains(a.RequesterId))))
            .ToListAsync(cancellationToken);
        return amizades
            .Select(a => a.RequesterId == userId ? a.AddresseeId : a.RequesterId)
            .Zip(amizades, (quem, a) => (quem, apelido: a.ApelidoDadoPor(quem)))
            .Where(x => x.apelido is not null)
            .ToDictionary(x => x.quem, x => x.apelido!);
    }

    public Task<MensagemDaConversa?> BuscarMensagemAsync(Guid conversaId, Guid mensagemId, CancellationToken cancellationToken) =>
        db.MensagensDasConversas.SingleOrDefaultAsync(m => m.Id == mensagemId && m.ConversaId == conversaId, cancellationToken);

    public Task<MensagemDaConversa?> UltimaDeTextoAsync(Guid conversaId, CancellationToken cancellationToken) =>
        db.MensagensDasConversas
            .AsNoTracking()
            .Where(m => m.ConversaId == conversaId && m.Tipo == TipoDaMensagem.Texto && m.ApagadaEm == null)
            .OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id)
            .FirstOrDefaultAsync(cancellationToken);

    public Task<int> ContarDoAutorAsync(Guid conversaId, Guid autorId, DateTimeOffset desde, CancellationToken cancellationToken) =>
        db.MensagensDasConversas.CountAsync(
            m => m.ConversaId == conversaId && m.CreatedAt > desde && m.AutorId == autorId && m.Tipo == TipoDaMensagem.Texto, cancellationToken);

    public async Task<IReadOnlySet<Guid>> AmigosEntreAsync(Guid userId, IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken)
    {
        if (ids.Count == 0)
        {
            return new HashSet<Guid>();
        }

        return await db.Amizades
            .Where(a => a.Status == StatusDaAmizade.Aceita
                && ((a.RequesterId == userId && ids.Contains(a.AddresseeId)) || (a.AddresseeId == userId && ids.Contains(a.RequesterId))))
            .Select(a => a.RequesterId == userId ? a.AddresseeId : a.RequesterId)
            .ToHashSetAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Guid>> IdsDosGruposAsync(Guid userId, CancellationToken cancellationToken) =>
        await (
            from p in db.ParticipantesDasConversas
            where p.UserId == userId
            join c in db.Conversas on p.ConversaId equals c.Id
            where c.ChaveDoPar == null && c.CampanhaId == null
            select c.Id)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<(Guid ConversaId, Guid Outro)>> ApagarAsDeDoisAsync(Guid userId, CancellationToken cancellationToken)
    {
        var dela = db.Conversas.Where(c =>
            c.ChaveDoPar != null && db.ParticipantesDasConversas.Any(p => p.ConversaId == c.Id && p.UserId == userId));
        var outros = await (
            from c in dela
            join p in db.ParticipantesDasConversas on c.Id equals p.ConversaId
            where p.UserId != userId
            select new { p.ConversaId, p.UserId })
            .ToListAsync(cancellationToken);
        await dela.ExecuteDeleteAsync(cancellationToken);
        return [.. outros.Select(o => (o.ConversaId, o.UserId))];
    }

    public async Task<IReadOnlyList<string>> ApagarMensagensAntesDeAsync(DateTimeOffset limite, CancellationToken cancellationToken)
    {
        var velhas = db.MensagensDasConversas.Where(m => m.CreatedAt < limite);
        var fotos = await PathsAsync(velhas, cancellationToken);
        await velhas.ExecuteDeleteAsync(cancellationToken);
        return fotos;
    }

    public async Task<IReadOnlyList<string>> FotosDaConversaAsync(Guid conversaId, CancellationToken cancellationToken) =>
    [
        .. await PathsAsync(db.MensagensDasConversas.Where(m => m.ConversaId == conversaId), cancellationToken),
        .. await FotosDosGruposAsync(db.Conversas.Where(c => c.Id == conversaId), cancellationToken),
    ];

    public async Task<IReadOnlyList<string>> FotosDaContaAsync(Guid userId, CancellationToken cancellationToken)
    {
        // As conversas que vão embora com ela: as de dois e os grupos sem mais ninguém.
        var somem = db.Conversas.Where(c =>
            db.ParticipantesDasConversas.Any(p => p.ConversaId == c.Id && p.UserId == userId)
            && (c.ChaveDoPar != null || !db.ParticipantesDasConversas.Any(p => p.ConversaId == c.Id && p.UserId != userId)));
        return
        [
            .. await PathsAsync(
                db.MensagensDasConversas.Where(m => m.AutorId == userId || somem.Any(c => c.Id == m.ConversaId)), cancellationToken),
            .. await FotosDosGruposAsync(somem, cancellationToken),
        ];
    }

    public async Task<IReadOnlySet<string>> FotosEmUsoAsync(IReadOnlyCollection<string> paths, CancellationToken cancellationToken) =>
        await db.MensagensDasConversas
            .Where(m => m.Foto != null && paths.Contains(m.Foto.Path))
            .Select(m => m.Foto!.Path)
            .Union(db.Conversas.Where(c => c.FotoPath != null && paths.Contains(c.FotoPath)).Select(c => c.FotoPath!))
            .ToHashSetAsync(cancellationToken);

    private static async Task<IReadOnlyList<string>> FotosDosGruposAsync(IQueryable<Conversa> conversas, CancellationToken cancellationToken) =>
        await conversas.Where(c => c.FotoPath != null).Select(c => c.FotoPath!).ToListAsync(cancellationToken);

    private static async Task<IReadOnlyList<string>> PathsAsync(IQueryable<MensagemDaConversa> mensagens, CancellationToken cancellationToken) =>
        await mensagens.Where(m => m.Foto != null).Select(m => m.Foto!.Path).ToListAsync(cancellationToken);

    public void Adicionar(Conversa conversa) => db.Conversas.Add(conversa);

    public void Adicionar(ParticipanteDaConversa participante) => db.ParticipantesDasConversas.Add(participante);

    public void Adicionar(MensagemDaConversa mensagem) => db.MensagensDasConversas.Add(mensagem);

    public void Adicionar(ReacaoDaMensagem reacao) => db.ReacoesDasMensagens.Add(reacao);

    public void Remover(ReacaoDaMensagem reacao) => db.ReacoesDasMensagens.Remove(reacao);

    public void Adicionar(VotoNaEnquete voto) => db.VotosNasEnquetes.Add(voto);

    public void Remover(VotoNaEnquete voto) => db.VotosNasEnquetes.Remove(voto);

    public void Remover(Conversa conversa) => db.Conversas.Remove(conversa);

    public void Remover(ParticipanteDaConversa participante) => db.ParticipantesDasConversas.Remove(participante);

    public async Task<bool> SalvarAsync(CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException ex) when (ex is DbUpdateConcurrencyException
            || ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            db.ChangeTracker.Clear();
            return false;
        }
    }
}
