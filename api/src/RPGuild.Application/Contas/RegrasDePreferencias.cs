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
    /// ou seguida da cor dos números, da textura, do material e, se a pessoa trocou, da fonte dos números e do
    /// som (#RRGGBB/#RRGGBB/marmore/neon/cinzel/pedra). O back não conhece as listas de cada um.
    /// </summary>
    public static bool CorDoDadoValida(string cor) =>
        cor.Length <= CorDoDadoTamanhoMaximo && (IdDeDadoPronto().IsMatch(cor) || DadoPersonalizado().IsMatch(cor));

    public static bool EhDadoPersonalizado(string? cor) => cor is not null && cor.StartsWith('#');

    /// <summary>
    /// O dado personalizado é gravado em minúsculas; o id de um dado pronto já nasce em minúsculas.
    /// </summary>
    public static string? NormalizarCorDoDado(string? cor) => cor?.ToLowerInvariant();

    /// <summary>
    /// Quantos dados personalizados cada pessoa guarda.
    /// </summary>
    public const int MaximoDeDadosSalvos = 12;

    public static bool DadoSalvoValido(string? dado) => EhDadoPersonalizado(dado) && CorDoDadoValida(dado!);

    /// <summary>
    /// A lista de dados salvos depois de trocar as preferências. Com <paramref name="novos"/>, ela substitui a guardada;
    /// sem ela, o dado personalizado em uso entra no fim, se ainda não estiver na lista e couber.
    /// </summary>
    public static string[] DadosSalvos(IReadOnlyList<string> guardados, IReadOnlyList<string>? novos, string? corDoDado)
    {
        if (novos is not null)
        {
            return [.. novos.Select(d => d.ToLowerInvariant()).Distinct()];
        }

        return EhDadoPersonalizado(corDoDado) && !guardados.Contains(corDoDado!) && guardados.Count < MaximoDeDadosSalvos
            ? [.. guardados, corDoDado!]
            : [.. guardados];
    }

    [GeneratedRegex(@"^[a-z0-9_-]{1,32}$")]
    private static partial Regex IdDeDadoPronto();

    [GeneratedRegex(@"^#[0-9a-fA-F]{6}(/#[0-9a-fA-F]{6}/[a-z0-9_-]{1,20}/[a-z0-9_-]{1,16}(/[a-z0-9_-]{1,10}){0,2})?$")]
    private static partial Regex DadoPersonalizado();
}
