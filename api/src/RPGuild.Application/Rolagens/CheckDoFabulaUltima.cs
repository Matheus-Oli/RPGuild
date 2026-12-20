using System.Text.RegularExpressions;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// O Check do Fabula Ultima (livro básico, p. 38 a 47): dois dados de atributo e modificadores. As mesmas contas estão no
/// front (<c>web/src/features/rolagens/checkFu.ts</c>): mudou uma, mude a outra.
/// </summary>
public static partial class CheckDoFabulaUltima
{
    /// <summary>
    /// O tipo do teste no <c>check</c> da rolagem.
    /// </summary>
    public const string Tipo = "fu_check";

    public const int DificuldadeMaxima = 99;

    /// <summary>
    /// A Difficulty Level do Support Check no Group Check (p. 50).
    /// </summary>
    public const int DificuldadeDoApoio = 10;
    public const int ForcaMaximaDoBond = 3;
    public const int NomeTamanhoMaximo = 80;
    public const int DanoMaximo = 999;

    /// <summary>
    /// Os tipos de dano (p. 92).
    /// </summary>
    public static readonly string[] TiposDeDano = ["physical", "air", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];

    public static readonly string[] Atributos = ["dex", "ins", "mig", "wlp"];

    /// <summary>
    /// O que dá para invocar para rolar de novo. "extra" é o quarto Traço do Villain (NPC, passo 18).
    /// </summary>
    public static readonly string[] Traits = ["identity", "theme", "origin", "extra"];

    /// <summary>
    /// As Opportunities do livro (p. 41), mais "other" (uma reviravolta combinada com o mestre, escrita na nota).
    /// </summary>
    public static readonly string[] Oportunidades =
        ["afflict", "assess", "bond", "unmask", "favor", "information", "lost-item", "faux-pas", "progress", "plot-twist", "advantage", "other"];

    public const int NotaDaOportunidadeTamanhoMaximo = 200;

    /// <summary>
    /// A fórmula já normalizada é de exatamente dois dados de atributo (d6 a d12), com ou sem um modificador:
    /// "1d8+1d10", "1d6+1d6-2".
    /// </summary>
    public static bool FormulaValida(string final) => Formula().IsMatch(final);

    [GeneratedRegex(@"^1d(6|8|10|12)\+1d(6|8|10|12)([+-]\d{1,3})?$", RegexOptions.CultureInvariant)]
    private static partial Regex Formula();

    /// <summary>
    /// High Roll: o maior dos dois dados.
    /// </summary>
    public static int HighRoll(int a, int b) => Math.Max(a, b);

    /// <summary>
    /// Critical Success: os dois dados com o mesmo número, 6 ou mais.
    /// </summary>
    public static bool Critical(int a, int b) => a == b && a >= 6;

    /// <summary>
    /// Fumble: os dois dados em 1.
    /// </summary>
    public static bool Fumble(int a, int b) => a == 1 && b == 1;

    /// <summary>
    /// Critical sempre passa, Fumble sempre falha; fora isso, o total precisa chegar à Difficulty Level. Sem Difficulty
    /// Level, null.
    /// </summary>
    public static bool? Passou(int a, int b, int total, int? dificuldade) =>
        dificuldade is not { } dl ? null : Critical(a, b) || (!Fumble(a, b) && total >= dl);

    /// <summary>
    /// O teste com o resultado dos dois dados. <paramref name="total"/> já tem a força do Bond, se houver. No ataque, o
    /// dano é refeito com o HR (HR + n). Contra um alvo de Defense escondida (que a rolagem não grava),
    /// <paramref name="defesaEscondida"/> é a Defense dele agora; sem ela (o alvo saiu da lista), o "passou" fica como
    /// estava.
    /// <para>
    /// Feitiço ofensivo com alvos do conflito (passo 8): um Magic Check só, e cada alvo é atingido se a Magic Defense
    /// dele for igual ou menor que o total (Critical atinge todos, Fumble nenhum, p. 116).
    /// <paramref name="magicasEscondidas"/> traz a Magic Defense de agora dos alvos escondidos; um que saiu da lista fica
    /// como estava.
    /// </para>
    /// </summary>
    public static TesteDaRolagemResponse ComResultado(
        TesteDaRolagemResponse teste,
        IReadOnlyList<int> dados,
        int total,
        int? defesaEscondida = null,
        IReadOnlyDictionary<Guid, int>? magicasEscondidas = null)
    {
        var dificuldade = teste.DificuldadeNumerica ?? (teste.AlvoDoAtaque is { Escondida: true } ? defesaEscondida : null);
        var semComoComparar = dificuldade is null && teste.AlvoDoAtaque is { Escondida: true };
        var highRoll = HighRoll(dados[0], dados[1]);
        var critical = Critical(dados[0], dados[1]);
        var fumble = Fumble(dados[0], dados[1]);
        return teste with
        {
            HighRoll = highRoll,
            Critical = critical,
            Fumble = fumble,
            Passou = semComoComparar ? teste.Passou : Passou(dados[0], dados[1], total, dificuldade),
            // Estudar um NPC: a faixa segue o total (Bond invocado e Trait refeito mudam o resultado).
            Estudo = teste.Estudo is { } estudo ? estudo with { Faixa = EstudoDeNpc.Faixa(total, fumble, estudo.Omnidex) } : null,
            Arma = teste.Arma is { } arma ? arma with { Total = Dano(arma.SemHighRoll == true ? 0 : highRoll, arma.Dano) } : null,
            Feitico = teste.Feitico is { } feitico
                ? feitico with { Total = feitico.Dano is { } n ? Dano(highRoll, n) : null }
                : null,
            AlvosDoFeitico = teste.AlvosDoFeitico?
                .Select(alvo =>
                {
                    var defesa = alvo.DefesaMagica
                        ?? (magicasEscondidas is not null && magicasEscondidas.TryGetValue(alvo.Id, out var agora) ? agora : null);
                    return defesa is null && !critical && !fumble
                        ? alvo
                        : alvo with { Atingido = Passou(dados[0], dados[1], total, defesa ?? 0) == true };
                })
                .ToList(),
        };
    }

    /// <summary>
    /// O dano de um ataque: HR + n, nunca abaixo de 0.
    /// </summary>
    public static int Dano(int highRoll, int n) => Math.Max(0, highRoll + n);

    /// <summary>
    /// Os valores dos dois dados, na ordem da fórmula.
    /// </summary>
    public static IReadOnlyList<int> Valores(FormulaRolada rolada) =>
        [.. rolada.Resultados.OfType<TermoRolado>().SelectMany(t => t.Dados).Select(d => d.Valor)];

    /// <summary>
    /// Devolve os valores guardados nos dados que ficam e sorteia só os escolhidos (a ordem é a da fórmula).
    /// </summary>
    public sealed class DadosRefeitos(IReadOnlyList<int> antes, IReadOnlyCollection<int> refazer, IDados dados) : IDados
    {
        private int proximo;

        public int Rolar(int lados)
        {
            var indice = proximo++;
            return refazer.Contains(indice) ? dados.Rolar(lados) : antes[indice];
        }
    }
}
