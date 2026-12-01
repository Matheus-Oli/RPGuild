using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Rolagens;
using RPGuild.Domain.Rolagens;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Rolagens;

public sealed class RolagemRepository(AppDbContext db) : IRolagemRepository
{
    private const string EscapeDoLike = "\\";

    public async Task AdicionarAsync(Rolagem rolagem, CancellationToken cancellationToken) =>
        await db.Rolagens.AddAsync(rolagem, cancellationToken);

    public Task<FichaParaRolar?> FichaAsync(Guid fichaId, CancellationToken cancellationToken) =>
        db.Fichas.AsNoTracking()
            .Where(f => f.Id == fichaId)
            .Join(db.Campanhas, f => f.CampaignId, c => c.Id, (f, c) => new FichaParaRolar(f.Id, f.CampaignId, f.OwnerId, c.OwnerId, f.Nome))
            .SingleOrDefaultAsync(cancellationToken);

    public Task<PessoaGuardada> PessoaAsync(Guid userId, CancellationToken cancellationToken) =>
        db.Users
            .Where(u => u.Id == userId)
            .Select(u => new PessoaGuardada(u.Id, u.Nome, u.Nick, u.AvatarPath))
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
                (r, u) => new { Rolagem = r, u.Nome, u.Nick, u.AvatarPath })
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

    public Task SalvarAlteracoesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);

    private static string EscaparLike(string texto) =>
        texto.Replace(EscapeDoLike, EscapeDoLike + EscapeDoLike).Replace("%", EscapeDoLike + "%").Replace("_", EscapeDoLike + "_");
}
