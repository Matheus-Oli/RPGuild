using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Documentos;
using RPGuild.Domain.Documentos;
using RPGuild.Infrastructure.Persistence;
using RPGuild.Infrastructure.Persistence.Configurations;

namespace RPGuild.Infrastructure.Documentos;

public sealed class DocumentoRepository(AppDbContext db) : IDocumentoRepository, IDocumentosDaCampanha
{
    public async Task AdicionarAsync(Pasta pasta, CancellationToken cancellationToken) =>
        await db.Pastas.AddAsync(pasta, cancellationToken);

    public async Task AdicionarAsync(Documento documento, CancellationToken cancellationToken) =>
        await db.Documentos.AddAsync(documento, cancellationToken);

    public Task<Pasta?> BuscarPastaAsync(Guid pastaId, CancellationToken cancellationToken) =>
        db.Pastas.SingleOrDefaultAsync(p => p.Id == pastaId, cancellationToken);

    public Task<Documento?> BuscarDocumentoAsync(Guid documentoId, CancellationToken cancellationToken) =>
        db.Documentos.SingleOrDefaultAsync(d => d.Id == documentoId, cancellationToken);

    public Task<Documento?> BuscarDocumentoParaAlterarAsync(Guid documentoId, CancellationToken cancellationToken) =>
        db.Documentos
            .FromSql($"SELECT * FROM documents WHERE id = {documentoId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<(Guid CampanhaId, Guid DonoId)?> ArvoreDoDocumentoAsync(Guid documentoId, CancellationToken cancellationToken)
    {
        var arvore = await db.Documentos.AsNoTracking()
            .Where(d => d.Id == documentoId)
            .Select(d => new { d.CampaignId, d.OwnerId })
            .SingleOrDefaultAsync(cancellationToken);
        return arvore is null ? null : (arvore.CampaignId, arvore.OwnerId);
    }

    public Task<PessoaGuardada> PessoaAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        db.Users
            .Where(u => u.Id == userId)
            .Select(u => new PessoaGuardada(
                u.Id,
                u.Nome,
                u.Nick,
                db.FotosNasCampanhas.Where(f => f.CampaignId == campanhaId && f.UserId == u.Id).Select(f => f.Path).FirstOrDefault() ?? u.AvatarPath))
            .SingleAsync(cancellationToken);

    public async Task TravarArvoreAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken)
    {
        var chave = $"documentos:{campanhaId}:{donoId}";
        await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(hashtextextended({chave}, 0))", cancellationToken);
    }

    public async Task<int> ProximaPosicaoAsync(Guid campanhaId, Guid donoId, Guid? pastaId, CancellationToken cancellationToken)
    {
        var pastas = await PastasDoNivel(campanhaId, donoId, pastaId).MaxAsync(p => (int?)p.Posicao, cancellationToken);
        var documentos = await DocumentosDoNivel(campanhaId, donoId, pastaId).MaxAsync(d => (int?)d.Posicao, cancellationToken);
        return Math.Max(pastas ?? -1, documentos ?? -1) + 1;
    }

    public async Task<IReadOnlyList<ItemDoNivel>> ItensDoNivelAsync(
        Guid campanhaId, Guid donoId, Guid? pastaId, CancellationToken cancellationToken)
    {
        var pastas = await PastasDoNivel(campanhaId, donoId, pastaId)
            .Select(p => new { p.Id, p.Posicao, p.CreatedAt })
            .ToListAsync(cancellationToken);
        var documentos = await DocumentosDoNivel(campanhaId, donoId, pastaId)
            .Select(d => new { d.Id, d.Posicao, d.CreatedAt })
            .ToListAsync(cancellationToken);

        return
        [
            .. pastas.Select(p => (p.Posicao, p.CreatedAt, p.Id, Item: new ItemDoNivel(RegrasDeDocumento.TipoPasta, p.Id)))
                .Concat(documentos.Select(d => (d.Posicao, d.CreatedAt, d.Id, Item: new ItemDoNivel(RegrasDeDocumento.TipoDocumento, d.Id))))
                .OrderBy(i => i.Posicao)
                .ThenBy(i => i.CreatedAt)
                .ThenBy(i => i.Id)
                .Select(i => i.Item),
        ];
    }

    public async Task RenumerarAsync(IReadOnlyList<ItemDoNivel> itens, CancellationToken cancellationToken)
    {
        for (var posicao = 0; posicao < itens.Count; posicao++)
        {
            var (tipo, id) = itens[posicao];
            var nova = posicao;
            if (tipo == RegrasDeDocumento.TipoPasta)
            {
                await db.Pastas.Where(p => p.Id == id).ExecuteUpdateAsync(s => s.SetProperty(p => p.Posicao, nova), cancellationToken);
            }
            else
            {
                await db.Documentos.Where(d => d.Id == id).ExecuteUpdateAsync(s => s.SetProperty(d => d.Posicao, nova), cancellationToken);
            }
        }
    }

    public Task<bool> TemSubpastasAsync(Guid pastaId, CancellationToken cancellationToken) =>
        db.Pastas.AnyAsync(p => p.ParentId == pastaId, cancellationToken);

    public async Task<IReadOnlyList<Pasta>> PastasDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken) =>
        await db.Pastas.AsNoTracking().Where(p => p.CampaignId == campanhaId && p.OwnerId == donoId).ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<DocumentoNaLista>> DocumentosDosDonosAsync(
        Guid campanhaId, IReadOnlyCollection<Guid> donoIds, Guid? vistosPor, CancellationToken cancellationToken) =>
        await db.Documentos.AsNoTracking()
            .Where(d => d.CampaignId == campanhaId
                && donoIds.Contains(d.OwnerId)
                && (vistosPor == null || d.Visibilidade == VisibilidadeDoDocumento.Publica || d.VisivelPara.Contains(vistosPor.Value)))
            .Select(d => new DocumentoNaLista(d.Id, d.OwnerId, d.FolderId, d.Titulo, d.Visibilidade, d.VisivelPara.Count > 0, d.Posicao, d.CreatedAt, d.UpdatedAt))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<DocumentoApagado>> DocumentosDaPastaAsync(Guid pastaId, CancellationToken cancellationToken) =>
        await db.Documentos.AsNoTracking()
            .Where(d => d.FolderId == pastaId || db.Pastas.Any(p => p.Id == d.FolderId && p.ParentId == pastaId))
            .Select(d => new DocumentoApagado(d.Id, d.OwnerId, d.Visibilidade == VisibilidadeDoDocumento.Publica, d.VisivelPara, d.Conteudo))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Documento>> DocumentosDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken) =>
        await db.Documentos.Where(d => d.CampaignId == campanhaId && d.OwnerId == donoId).ToListAsync(cancellationToken);

    public async Task PararDeCompartilharComAsync(Guid campanhaId, Guid jogadorId, CancellationToken cancellationToken) =>
        await db.Database.ExecuteSqlAsync(
            $"""
            UPDATE documents SET visivel_para = array_remove(visivel_para, {jogadorId})
            WHERE campaign_id = {campanhaId} AND {jogadorId} = ANY(visivel_para)
            """,
            cancellationToken);

    public Task<int> ContarDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken) =>
        db.Documentos.CountAsync(d => d.CampaignId == campanhaId && d.OwnerId == donoId, cancellationToken);

    public Task<Documento?> DiarioDaCampanhaAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        db.Documentos.SingleOrDefaultAsync(d => d.CampaignId == campanhaId && d.Diario, cancellationToken);

    public async Task RemoverPastasDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken) =>
        await db.Pastas.Where(p => p.CampaignId == campanhaId && p.OwnerId == donoId).ExecuteDeleteAsync(cancellationToken);

    public async Task RemoverTudoDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken)
    {
        await db.Documentos.Where(d => d.CampaignId == campanhaId && d.OwnerId == donoId).ExecuteDeleteAsync(cancellationToken);
        await RemoverPastasDoDonoAsync(campanhaId, donoId, cancellationToken);

        // O ExecuteDelete não mexe no que o contexto já carregou, e a exclusão da conta falharia ao achar os documentos ainda ali.
        foreach (var entrada in db.ChangeTracker.Entries<Documento>()
            .Where(e => e.Entity.CampaignId == campanhaId && e.Entity.OwnerId == donoId)
            .ToList())
        {
            entrada.State = EntityState.Detached;
        }
    }

    public async Task<DiarioDaCampanhaResponse?> DiarioAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.Documentos.AsNoTracking()
            .Where(d => d.CampaignId == campanhaId && d.Diario)
            .Select(d => new DiarioDaCampanhaResponse(d.Id, d.Titulo))
            .SingleOrDefaultAsync(cancellationToken);

    public Task<int> ContarVisiveisAsync(Guid campanhaId, Guid userId, bool ehMestre, CancellationToken cancellationToken) =>
        db.Documentos.CountAsync(
            d => d.CampaignId == campanhaId && (ehMestre
                    || d.OwnerId == userId
                    || d.Visibilidade == VisibilidadeDoDocumento.Publica
                    || d.VisivelPara.Contains(userId)),
            cancellationToken);

    public async Task<IReadOnlyList<string>> ConteudosAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await db.Documentos.AsNoTracking().Where(d => d.CampaignId == campanhaId).Select(d => d.Conteudo).ToListAsync(cancellationToken);

    // O path aparece no conteúdo dentro da URL pública da imagem (attrs.src); basta procurá-lo no texto do JSONB.
    public async Task<IReadOnlyCollection<string>> PathsEmUsoAsync(IReadOnlyCollection<string> paths, CancellationToken cancellationToken) =>
        await db.Database
            .SqlQuery<string>(
                $"""
                SELECT p AS "Value"
                FROM unnest({paths.ToArray()}) AS p
                WHERE EXISTS (SELECT 1 FROM documents d WHERE strpos(d.conteudo::text, p) > 0)
                """)
            .ToListAsync(cancellationToken);

    public void Remover(Pasta pasta) => db.Pastas.Remove(pasta);

    public void Remover(Documento documento) => db.Documentos.Remove(documento);

    public async Task SalvarAlteracoesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: DocumentoConfiguration.IndiceDiario,
        })
        {
            throw new DiarioJaMarcadoException(ex);
        }
    }

    private IQueryable<Pasta> PastasDoNivel(Guid campanhaId, Guid donoId, Guid? pastaId) =>
        db.Pastas.Where(p => p.CampaignId == campanhaId && p.OwnerId == donoId && p.ParentId == pastaId);

    private IQueryable<Documento> DocumentosDoNivel(Guid campanhaId, Guid donoId, Guid? pastaId) =>
        db.Documentos.Where(d => d.CampaignId == campanhaId && d.OwnerId == donoId && d.FolderId == pastaId);
}
