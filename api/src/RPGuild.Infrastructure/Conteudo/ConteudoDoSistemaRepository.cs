using Microsoft.EntityFrameworkCore;
using RPGuild.Application.Conteudo;
using RPGuild.Infrastructure.Persistence;
using RPGuild.Infrastructure.Persistence.Configurations;

namespace RPGuild.Infrastructure.Conteudo;

public sealed class ConteudoDoSistemaRepository(AppDbContext db) : IConteudoDoSistemaRepository
{
    // Chave da advisory lock da carga do seed (qualquer número fixo; só a carga usa).
    private const long TravaDaCarga = 2026_12_04_01;

    public async Task<bool> TabelaExisteAsync(CancellationToken cancellationToken) =>
        await db.Database
            .SqlQuery<bool>($"SELECT to_regclass({"public." + ConteudoDoSistemaConfiguration.Tabela}) IS NOT NULL AS \"Value\"")
            .SingleAsync(cancellationToken);

    public async Task<IReadOnlyDictionary<string, int>> SistemasAsync(CancellationToken cancellationToken) =>
        await db.SistemasDeJogo.AsNoTracking().ToDictionaryAsync(s => s.Slug, s => s.Id, cancellationToken);

    // Trava de transação: sai sozinha no commit ou no rollback. Outra instância que suba ao mesmo tempo espera aqui e,
    // quando entra, já acha tudo gravado.
    public async Task ExecutarComTravaAsync(Func<Task> trabalho, CancellationToken cancellationToken)
    {
        await using var transacao = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock({TravaDaCarga})", cancellationToken);
        await trabalho();
        await transacao.CommitAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<LinhaDeConteudo>> ListarAsync(CancellationToken cancellationToken) =>
        await db.ConteudosDoSistema
            .AsNoTracking()
            .Select(c => new LinhaDeConteudo(c.SystemId, c.Tipo, c.Slug, c.Origem, c.Nome, c.Dados, c.Versao))
            .ToListAsync(cancellationToken);

    // ON CONFLICT no índice único: a linha que já existe não vira 23505 (que abortaria a transação), só não é gravada.
    public async Task<bool> InserirAsync(LinhaDeConteudo linha, CancellationToken cancellationToken) =>
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            INSERT INTO system_content (id, system_id, tipo, slug, nome, origem, dados, versao)
            VALUES ({Guid.CreateVersion7()}, {linha.SystemId}, {linha.Tipo}, {linha.Slug}, {linha.Nome}, {linha.Origem}, {linha.Dados}::jsonb, {linha.Versao})
            ON CONFLICT (system_id, tipo, slug, origem) DO NOTHING
            """,
            cancellationToken) == 1;

    public async Task AtualizarAsync(LinhaDeConteudo linha, CancellationToken cancellationToken) =>
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            UPDATE system_content
            SET nome = {linha.Nome}, dados = {linha.Dados}::jsonb, versao = {linha.Versao}
            WHERE system_id = {linha.SystemId} AND tipo = {linha.Tipo} AND slug = {linha.Slug} AND origem = {linha.Origem}
            """,
            cancellationToken);
}
