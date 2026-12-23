using System.Text.RegularExpressions;

namespace RPGuild.Application.Contas;

public static partial class RegrasDePreferencias
{
    public const int CorDoDadoTamanhoMaximo = 64;

    /// <summary>
    /// As cores da bandeja hexagonal e, com o prefixo "star-", as da estrela.
    /// </summary>
    public static readonly IReadOnlyList<string> CoresDaBandeja =
    [
        "blue", "white", "gold", "black", "pink", "purple", "green", "red",
        "star-yellow", "star-black", "star-white", "star-blue", "star-red", "star-green"
    ];

    public const int CorDaBandejaTamanhoMaximo = 16;

    /// <summary>
    /// Id de um dado pronto (minúsculas, dígitos, "-" e "_") ou um dado personalizado: a cor do corpo (#RRGGBB), sozinha
    /// ou seguida da cor dos números, da textura e do material (#RRGGBB/#RRGGBB/marmore/neon). O back não conhece as
    /// listas de prontos, texturas e materiais.
    /// </summary>
    public static bool CorDoDadoValida(string cor) => IdDeDadoPronto().IsMatch(cor) || DadoPersonalizado().IsMatch(cor);

    public static bool EhDadoPersonalizado(string? cor) => cor is not null && cor.StartsWith('#');

    /// <summary>
    /// O dado personalizado é gravado em minúsculas; o id de um dado pronto já nasce em minúsculas.
    /// </summary>
    public static string? NormalizarCorDoDado(string? cor) => cor?.ToLowerInvariant();

    [GeneratedRegex(@"^[a-z0-9_-]{1,32}$")]
    private static partial Regex IdDeDadoPronto();

    [GeneratedRegex(@"^#[0-9a-fA-F]{6}(/#[0-9a-fA-F]{6}/[a-z0-9_-]{1,20}/[a-z0-9_-]{1,16})?$")]
    private static partial Regex DadoPersonalizado();
}
