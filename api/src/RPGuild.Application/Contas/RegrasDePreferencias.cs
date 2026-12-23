using System.Text.RegularExpressions;

namespace RPGuild.Application.Contas;

public static partial class RegrasDePreferencias
{
    public const int CorDoDadoTamanhoMaximo = 32;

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
    /// Id de cor pronta (minúsculas, dígitos, "-" e "_") ou hexadecimal #RRGGBB. O back não conhece a lista de prontas.
    /// </summary>
    public static bool CorDoDadoValida(string cor) => IdDeCorPronta().IsMatch(cor) || CorHexadecimal().IsMatch(cor);

    /// <summary>
    /// O hexadecimal é gravado em minúsculas; o id de cor pronta já nasce em minúsculas.
    /// </summary>
    public static string? NormalizarCorDoDado(string? cor) => cor?.ToLowerInvariant();

    [GeneratedRegex(@"^[a-z0-9_-]{1,32}$")]
    private static partial Regex IdDeCorPronta();

    [GeneratedRegex(@"^#[0-9a-fA-F]{6}$")]
    private static partial Regex CorHexadecimal();
}
