using System.Text.Json;

namespace RPGuild.Application.Conteudo;

/// <summary>
/// Um registro de um arquivo do seed, como veio (o envelope da seção 3 da especificação). Campos ausentes ou com o tipo
/// errado ficam null; quem reclama é o <see cref="ValidadorDoSeed"/>.
/// </summary>
/// <param name="Arquivo">Caminho relativo à pasta do seed, com <c>/</c> (ex.: <c>2024/condicoes.json</c>).</param>
/// <param name="Pasta">Pasta de origem do arquivo (<c>2024</c> ou <c>legacy</c>).</param>
/// <param name="Posicao">Posição no array do arquivo, a partir de 1.</param>
public sealed record RegistroDoSeed(
    string Arquivo,
    string Pasta,
    int Posicao,
    string? System,
    string? Type,
    string? Slug,
    string? Name,
    string? Origin,
    int? Version,
    JsonElement? Data)
{
    /// <summary>
    /// Como o registro aparece nas mensagens: o slug, ou a posição quando não há slug.
    /// </summary>
    public string Identificacao => string.IsNullOrWhiteSpace(Slug) ? $"#{Posicao}" : Slug;
}

/// <param name="Erros">Arquivos que não deu para ler (JSON inválido, não é um array...).</param>
public sealed record LeituraDoSeed(IReadOnlyList<RegistroDoSeed> Registros, IReadOnlyList<string> Erros);

public interface IArquivosDoSeed
{
    /// <summary>
    /// Pasta lida, para o log.
    /// </summary>
    string Pasta { get; }

    /// <summary>
    /// Lê <c>{2024,legacy}/*.json</c> da pasta do seed.
    /// </summary>
    Task<LeituraDoSeed> LerAsync(CancellationToken cancellationToken);
}
