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
            join u in db.Users on p.UserId equals u.Id
            orderby p.EntrouEm, p.UserId
            select new { p.ConversaId, Membro = new MembroDaLista(new PessoaDaLista(u.Id, u.Nome, u.Nick, u.AvatarPath), p.LidaAte) })
            .ToListAsync(cancellationToken))
            .ToLookup(m => m.ConversaId, m => m.Membro);

        // O autor da última pode já ter saído do grupo.
        var autores = minhas.Where(c => c.Ultima is not null).Select(c => c.Ultima!.AutorId).Distinct().ToList();
        var pessoas = await db.Users
            .Where(u => autores.Contains(u.Id))
            .Select(u => new PessoaDaLista(u.Id, u.Nome, u.Nick, u.AvatarPath))
            .ToDictionaryAsync(p => p.Id, cancellationToken);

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
                c.Ultima is not null && pessoas.TryGetValue(c.Ultima.AutorId, out var autor) ? new MensagemDaLista(c.Ultima, autor) : null,
                c.NaoLidas,
                c.Conversa.ChaveDoPar is not null && membros[c.Conversa.Id].Any(m => amigos.Contains(m.Pessoa.Id)),
                c.Campanha?.Nome)),
        ];
    }

    public Task<Conversa?> BuscarAsync(Guid conversaId, Guid userId, CancellationToken cancellationToken) =>
        db.Conversas.SingleOrDefaultAsync(
            c => c.Id == conversaId && db.ParticipantesDasConversas.Any(p => p.ConversaId == c.Id && p.UserId == userId), cancellationToken);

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
        var consulta = db.MensagensDasConversas.Where(m => m.ConversaId == conversaId && m.CreatedAt >= desde);
        if (apos is not null)
        {
            var (criadaEm, id) = (apos.CriadoEm, apos.Id);
            consulta = consulta.Where(m => m.CreatedAt < criadaEm || (m.CreatedAt == criadaEm && m.Id < id));
        }

        return await (
            from m in consulta
            join u in db.Users on m.AutorId equals u.Id
            orderby m.CreatedAt descending, m.Id descending
            select new MensagemDaLista(m, new PessoaDaLista(u.Id, u.Nome, u.Nick, u.AvatarPath)))
            .Take(quantidade)
            .AsNoTracking()
            .ToListAsync(cancellationToken);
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

    public Task<IReadOnlyList<string>> FotosDaConversaAsync(Guid conversaId, CancellationToken cancellationToken) =>
        PathsAsync(db.MensagensDasConversas.Where(m => m.ConversaId == conversaId), cancellationToken);

    public Task<IReadOnlyList<string>> FotosDaContaAsync(Guid userId, CancellationToken cancellationToken)
    {
        // As conversas que vão embora com ela: as de dois e os grupos sem mais ninguém.
        var somem = db.Conversas.Where(c =>
            db.ParticipantesDasConversas.Any(p => p.ConversaId == c.Id && p.UserId == userId)
            && (c.ChaveDoPar != null || !db.ParticipantesDasConversas.Any(p => p.ConversaId == c.Id && p.UserId != userId)));
        return PathsAsync(
            db.MensagensDasConversas.Where(m => m.AutorId == userId || somem.Any(c => c.Id == m.ConversaId)), cancellationToken);
    }

    public async Task<IReadOnlySet<string>> FotosEmUsoAsync(IReadOnlyCollection<string> paths, CancellationToken cancellationToken) =>
        await db.MensagensDasConversas
            .Where(m => m.Foto != null && paths.Contains(m.Foto.Path))
            .Select(m => m.Foto!.Path)
            .ToHashSetAsync(cancellationToken);

    private static async Task<IReadOnlyList<string>> PathsAsync(IQueryable<MensagemDaConversa> mensagens, CancellationToken cancellationToken) =>
        await mensagens.Where(m => m.Foto != null).Select(m => m.Foto!.Path).ToListAsync(cancellationToken);

    public void Adicionar(Conversa conversa) => db.Conversas.Add(conversa);

    public void Adicionar(ParticipanteDaConversa participante) => db.ParticipantesDasConversas.Add(participante);

    public void Adicionar(MensagemDaConversa mensagem) => db.MensagensDasConversas.Add(mensagem);

    public void Remover(Conversa conversa) => db.Conversas.Remove(conversa);

    public void Remover(ParticipanteDaConversa participante) => db.ParticipantesDasConversas.Remove(participante);

    public async Task<bool> SalvarAsync(CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            db.ChangeTracker.Clear();
            return false;
        }
    }
}
