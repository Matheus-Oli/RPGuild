using System.Text.Json;
using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Conteudo;

/// <summary>
/// Uma linha de <c>system_content</c>. <see cref="Dados"/> é o JSON de <c>data</c>.
/// </summary>
public sealed record LinhaDeConteudo(int SystemId, string Tipo, string Slug, string Origem, string Nome, string Dados, int Versao);

public interface IConteudoDoSistemaRepository
{
    /// <summary>
    /// Se a tabela <c>system_content</c> já existe (a migration pode não ter sido aplicada).
    /// </summary>
    Task<bool> TabelaExisteAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Id de cada sistema, pelo slug.
    /// </summary>
    Task<IReadOnlyDictionary<string, int>> SistemasAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Roda o trabalho numa transação só, sob a trava da carga (uma instância da API por vez). Sem commit, nada fica.
    /// </summary>
    Task ExecutarComTravaAsync(Func<Task> trabalho, CancellationToken cancellationToken);

    Task<IReadOnlyList<LinhaDeConteudo>> ListarAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Insere a linha. False: ela já existia (conflito no índice único), e nada muda.
    /// </summary>
    Task<bool> InserirAsync(LinhaDeConteudo linha, CancellationToken cancellationToken);

    Task AtualizarAsync(LinhaDeConteudo linha, CancellationToken cancellationToken);
}

/// <param name="Inseridos">Registros novos.</param>
/// <param name="Atualizados">Registros com a <c>version</c> do arquivo maior que a do banco.</param>
/// <param name="Iguais">Registros que já estavam no banco (mesma versão e mesmo conteúdo, ou inseridos por outra instância).</param>
/// <param name="Avisos">Conteúdo mudou sem subir a versão, versão do arquivo menor que a do banco ou registro que sumiu do arquivo.</param>
public sealed record ResultadoDaCarga(int Inseridos, int Atualizados, int Iguais, int Avisos);

/// <summary>
/// Carga do seed do Conteúdo D&amp;D em <c>system_content</c>, na subida da API. Idempotente: insere o que falta, atualiza só
/// quando a <c>version</c> do arquivo é maior e nunca apaga. Com qualquer erro de validação, nada é gravado. Nunca lança:
/// a API sobe mesmo com o seed quebrado, e o problema fica no log.
/// </summary>
public sealed class CargaDoSeed(
    IArquivosDoSeed arquivos, IConteudoDoSistemaRepository repositorio, VersoesDoCatalogo versoes, ILogger<CargaDoSeed> logger)
{
    public async Task<ResultadoDaCarga?> ExecutarAsync(CancellationToken cancellationToken)
    {
        try
        {
            if (!await repositorio.TabelaExisteAsync(cancellationToken))
            {
                logger.LogWarning("Conteúdo D&D: a tabela system_content ainda não existe (migration pendente?); seed não carregado.");
                return null;
            }

            var leitura = await arquivos.LerAsync(cancellationToken);
            if (leitura.Erros.Count > 0)
            {
                LogarErros(leitura.Erros);
                return null;
            }

            if (leitura.Registros.Count == 0)
            {
                logger.LogWarning("Conteúdo D&D: nenhum registro em {Pasta}; seed não carregado.", arquivos.Pasta);
                return null;
            }

            var sistemas = await repositorio.SistemasAsync(cancellationToken);
            var erros = ValidadorDoSeed.Validar(leitura.Registros, sistemas.Keys.ToHashSet(StringComparer.Ordinal));
            if (erros.Count > 0)
            {
                LogarErros(erros);
                return null;
            }

            ResultadoDaCarga? resultado = null;
            await repositorio.ExecutarComTravaAsync(
                async () => resultado = await GravarAsync(leitura.Registros, sistemas, cancellationToken),
                cancellationToken);

            // O conteúdo pode ter mudado: as ETags do catálogo são recalculadas na próxima consulta.
            versoes.Limpar();

            logger.LogInformation(
                "Conteúdo D&D: seed carregado de {Pasta}: {Inseridos} inseridos, {Atualizados} atualizados, {Iguais} iguais, {Avisos} avisos.",
                arquivos.Pasta, resultado!.Inseridos, resultado.Atualizados, resultado.Iguais, resultado.Avisos);
            return resultado;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Conteúdo D&D: a carga do seed falhou e nada foi gravado.");
            return null;
        }
    }

    private async Task<ResultadoDaCarga> GravarAsync(
        IReadOnlyList<RegistroDoSeed> registros, IReadOnlyDictionary<string, int> sistemas, CancellationToken cancellationToken)
    {
        var gravadas = (await repositorio.ListarAsync(cancellationToken))
            .ToDictionary(l => (l.SystemId, l.Tipo, l.Slug, l.Origem));
        int inseridos = 0, atualizados = 0, iguais = 0, avisos = 0;

        foreach (var registro in registros)
        {
            var linha = new LinhaDeConteudo(
                sistemas[registro.System!], registro.Type!, registro.Slug!, registro.Origin!, registro.Name!,
                registro.Data!.Value.GetRawText(), registro.Version!.Value);
            var chave = (linha.SystemId, linha.Tipo, linha.Slug, linha.Origem);

            if (!gravadas.Remove(chave, out var gravada))
            {
                if (await repositorio.InserirAsync(linha, cancellationToken))
                {
                    inseridos++;
                }
                else
                {
                    // Outra escrita gravou a mesma chave antes (23505 no índice único): conta como já existente.
                    logger.LogInformation("Conteúdo D&D: {Tipo} {Slug} ({Origem}) já existia; não gravado.", linha.Tipo, linha.Slug, linha.Origem);
                    iguais++;
                }
            }
            else if (linha.Versao > gravada.Versao)
            {
                await repositorio.AtualizarAsync(linha, cancellationToken);
                atualizados++;
            }
            else if (linha.Versao < gravada.Versao)
            {
                logger.LogWarning(
                    "Conteúdo D&D: version do arquivo ({VersaoArquivo}) menor que a do banco ({VersaoBanco}) em {Tipo} {Slug} ({Origem}); não gravado.",
                    linha.Versao, gravada.Versao, linha.Tipo, linha.Slug, linha.Origem);
                avisos++;
            }
            else if (MesmoConteudo(linha, gravada))
            {
                iguais++;
            }
            else
            {
                logger.LogWarning(
                    "Conteúdo D&D: conteúdo mudou sem subir a version em {Tipo} {Slug} ({Origem}); não gravado.",
                    linha.Tipo, linha.Slug, linha.Origem);
                avisos++;
            }
        }

        // O que sobrou está no banco e não nos arquivos. Nunca se apaga.
        foreach (var sobra in gravadas.Values.OrderBy(l => l.Origem).ThenBy(l => l.Tipo).ThenBy(l => l.Slug))
        {
            logger.LogWarning(
                "Conteúdo D&D: {Tipo} {Slug} ({Origem}) está no banco, mas sumiu dos arquivos; mantido.",
                sobra.Tipo, sobra.Slug, sobra.Origem);
            avisos++;
        }

        return new ResultadoDaCarga(inseridos, atualizados, iguais, avisos);
    }

    // O JSONB normaliza espaços e a ordem das chaves: compara o valor, não o texto.
    private static bool MesmoConteudo(LinhaDeConteudo arquivo, LinhaDeConteudo banco)
    {
        if (arquivo.Nome != banco.Nome)
        {
            return false;
        }

        using var doArquivo = JsonDocument.Parse(arquivo.Dados);
        using var doBanco = JsonDocument.Parse(banco.Dados);
        return JsonElement.DeepEquals(doArquivo.RootElement, doBanco.RootElement);
    }

    private void LogarErros(IReadOnlyList<string> erros) =>
        logger.LogError(
            "Conteúdo D&D: seed com {Quantidade} erro(s); nada foi gravado.{Erros}",
            erros.Count, string.Concat(erros.Select(e => $"{Environment.NewLine}  - {e}")));
}
