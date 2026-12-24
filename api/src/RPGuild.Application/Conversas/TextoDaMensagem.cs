using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using RPGuild.Domain.Contas;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

/// <summary>
/// As menções no texto: "@nick" de quem está na conversa.
/// </summary>
public static partial class Mencoes
{
    // Sem letra antes do @, para não pegar um e-mail.
    [GeneratedRegex("(?<![A-Za-z0-9_@.])@([A-Za-z0-9_]{3,20})(?![A-Za-z0-9_])")]
    private static partial Regex Arroba();

    /// <summary>
    /// Os nicks citados, normalizados. Quem é da conversa, o repositório confere.
    /// </summary>
    public static IReadOnlyCollection<string> Nicks(string texto) =>
        [.. Arroba().Matches(texto).Select(m => Nick.Normalizar(m.Groups[1].Value)).Distinct()];
}

public static class EmojiDaReacao
{
    private const int SeletorDeEmoji = 0xFE0F;
    private const int JuntaEmojis = 0x200D;

    /// <summary>
    /// Um emoji só, inteiro: com tom de pele, bandeira ou família, mas sem texto junto.
    /// </summary>
    public static bool EhValido(string? emoji)
    {
        if (string.IsNullOrEmpty(emoji) || emoji.Length > ReacaoDaMensagem.EmojiTamanhoMaximo || new StringInfo(emoji).LengthInTextElements != 1)
        {
            return false;
        }

        var ehEmoji = false;
        foreach (var parte in emoji.EnumerateRunes())
        {
            var categoria = Rune.GetUnicodeCategory(parte);
            if (Rune.IsLetter(parte)
                || parte == Rune.ReplacementChar
                || categoria is UnicodeCategory.Control or UnicodeCategory.SpacingCombiningMark
                || (categoria is UnicodeCategory.NonSpacingMark && parte.Value != SeletorDeEmoji)
                || (parte.Value < 0x80 && parte.Value is not ('#' or '*') && !Rune.IsDigit(parte)))
            {
                return false;
            }

            ehEmoji |= categoria is UnicodeCategory.OtherSymbol || parte.Value is SeletorDeEmoji or JuntaEmojis;
        }

        return ehEmoji;
    }
}

/// <summary>
/// A busca do banco sem a extensão unaccent: uma expressão regular em que cada letra casa com as versões acentuadas dela.
/// </summary>
public static class BuscaSemAcento
{
    private static readonly string[] Grupos = ["aáàâãä", "eéèêë", "iíìîï", "oóòôõö", "uúùûü", "cç", "nñ"];

    public static string Padrao(string texto)
    {
        var padrao = new StringBuilder();
        foreach (var letra in texto)
        {
            var minuscula = char.ToLowerInvariant(letra);
            if (Grupos.FirstOrDefault(g => g.Contains(minuscula)) is { } grupo)
            {
                // As maiúsculas vão escritas: fora do ASCII, o "sem maiúsculas" do Postgres depende do idioma do banco.
                padrao.Append('[').Append(grupo).Append(grupo.ToUpperInvariant()).Append(']');
            }
            else if (char.IsAscii(letra) && !char.IsLetterOrDigit(letra) && letra is not (' ' or '_'))
            {
                padrao.Append('\\').Append(letra);
            }
            else
            {
                padrao.Append(letra);
            }
        }

        return padrao.ToString();
    }
}
