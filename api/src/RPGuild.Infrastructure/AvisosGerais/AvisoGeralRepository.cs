using Microsoft.EntityFrameworkCore;
using RPGuild.Application.AvisosGerais;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.AvisosGerais;
using RPGuild.Domain.Notificacoes;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.AvisosGerais;

public sealed class AvisoGeralRepository(AppDbContext db) : IAvisoGeralRepository
{
    public async Task<IReadOnlyList<AvisoComContagem>> ListarAsync(int pular, int limite, CancellationToken cancellationToken) =>
        await db.AvisosGerais.AsNoTracking()
            .OrderByDescending(a => a.CreatedAt).ThenByDescending(a => a.Id)
            .Skip(pular)
            .Take(limite)
            .Select(a => new AvisoComContagem(
                a,
                db.LeiturasDosAvisos.Count(l => l.AvisoId == a.Id),
                a.PublicadoEm == null ? 0 : db.Users.Count(u => u.CreatedAt <= a.PublicadoEm)))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<AvisoGeral>> PendentesAsync(Guid userId, DateTimeOffset desde, CancellationToken cancellationToken) =>
        await db.AvisosGerais.AsNoTracking()
            .Where(a => a.PublicadoEm > desde
                && a.RetiradoEm == null
                && db.Users.Any(u => u.Id == userId && u.CreatedAt <= a.PublicadoEm)
                && !db.LeiturasDosAvisos.Any(l => l.AvisoId == a.Id && l.UserId == userId))
            .OrderBy(a => a.PublicadoEm).ThenBy(a => a.Id)
            .ToListAsync(cancellationToken);

    public Task<AvisoGeral?> BuscarAsync(Guid id, CancellationToken cancellationToken) =>
        db.AvisosGerais.SingleOrDefaultAsync(a => a.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Guid>> VencidosAsync(DateTimeOffset agora, CancellationToken cancellationToken) =>
        await db.AvisosGerais
            .Where(a => a.PublicadoEm == null && a.RetiradoEm == null && a.PublicarEm <= agora)
            .OrderBy(a => a.PublicarEm)
            .Select(a => a.Id)
            .ToListAsync(cancellationToken);

    public async Task<bool> MarcarPublicadoAsync(Guid id, DateTimeOffset agora, CancellationToken cancellationToken) =>
        await db.AvisosGerais
            .Where(a => a.Id == id && a.PublicadoEm == null && a.RetiradoEm == null)
            .ExecuteUpdateAsync(set => set.SetProperty(a => a.PublicadoEm, agora), cancellationToken) == 1;

    public async Task NotificarTodosAsync(AvisoGeralPublicado aviso, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        var dados = Notificador.Serializar(aviso);
        var contas = await db.Users.Select(u => u.Id).ToListAsync(cancellationToken);
        db.Notificacoes.AddRange(contas.Select(id => Notificacao.Criar(id, TiposDeNotificacao.AvisoGeral, dados, agora)));
        await db.SaveChangesAsync(cancellationToken);
    }

    public Task RenomearNotificacoesAsync(Guid id, string titulo, CancellationToken cancellationToken)
    {
        var dados = Notificador.Serializar(new AvisoGeralPublicado(id, titulo));
        return DoAviso(id).ExecuteUpdateAsync(set => set.SetProperty(n => n.Dados, dados), cancellationToken);
    }

    public Task ApagarNotificacoesAsync(Guid id, CancellationToken cancellationToken) =>
        DoAviso(id).ExecuteDeleteAsync(cancellationToken);

    public async Task MarcarLidoAsync(LeituraDoAviso leitura, CancellationToken cancellationToken)
    {
        await db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO announcement_reads (announcement_id, user_id, read_at)
            VALUES ({leitura.AvisoId}, {leitura.UserId}, {leitura.LidoEm})
            ON CONFLICT DO NOTHING
            """,
            cancellationToken);
        await DoAviso(leitura.AvisoId)
            .Where(n => n.UserId == leitura.UserId && n.LidaEm == null)
            .ExecuteUpdateAsync(set => set.SetProperty(n => n.LidaEm, leitura.LidoEm), cancellationToken);
    }

    public void Adicionar(AvisoGeral aviso) => db.AvisosGerais.Add(aviso);

    public void Remover(AvisoGeral aviso) => db.AvisosGerais.Remove(aviso);

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);

    private IQueryable<Notificacao> DoAviso(Guid id)
    {
        var doAviso = $$"""{"{{AvisoGeralPublicado.ChaveDoAviso}}":"{{id}}"}""";
        return db.Notificacoes.Where(n => n.Tipo == TiposDeNotificacao.AvisoGeral && EF.Functions.JsonContains(n.Dados, doAviso));
    }
}
