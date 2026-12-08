using Microsoft.Extensions.Configuration;

namespace RPGuild.Infrastructure.Conteudo;

/// <summary>
/// Seed do Conteúdo D&amp;D (<c>api/seed/dnd</c>), carregado na subida da API.
/// </summary>
public sealed class ConteudoDndOptions
{
    public const string Secao = "ConteudoDnd";

    public const string PastaPadrao = "seed/dnd";

    /// <summary>
    /// Carrega o seed na subida. Ligado por padrão, menos no ambiente Testing; "ConteudoDnd:Carregar" força.
    /// </summary>
    public bool Carregar { get; init; }

    /// <summary>
    /// Pasta com <c>2024/</c> e <c>legacy/</c>. Relativa ao diretório da aplicação (o build e a imagem copiam os JSONs
    /// para lá), ou absoluta.
    /// </summary>
    public string Pasta { get; init; } = PastaPadrao;

    public string PastaCompleta() => Path.GetFullPath(Pasta, AppContext.BaseDirectory);

    public static ConteudoDndOptions Ler(IConfiguration configuration, bool ambienteDeTestes)
    {
        var secao = configuration.GetSection(Secao);
        var pasta = secao["Pasta"];

        return new ConteudoDndOptions
        {
            Carregar = secao.GetValue<bool?>("Carregar") ?? !ambienteDeTestes,
            Pasta = string.IsNullOrWhiteSpace(pasta) ? PastaPadrao : pasta,
        };
    }
}
