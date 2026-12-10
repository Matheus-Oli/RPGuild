using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;
using RPGuild.Application.Comum;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Sorteio de um dado. No servidor, sempre com <see cref="RandomNumberGenerator"/>.
/// </summary>
public interface IDados
{
    /// <summary>
    /// Um número de 1 a <paramref name="lados"/>.
    /// </summary>
    int Rolar(int lados);
}

public sealed class DadosDoServidor : IDados
{
    public int Rolar(int lados) => RandomNumberGenerator.GetInt32(1, lados + 1);
}

/// <summary>
/// A notação de dados da RPGuild. Sem diferença de maiúsculas e minúsculas, espaços ignorados:
/// <list type="bullet">
/// <item>Termo de dado <c>NdM</c>, N de 1 a 50 (omitido = 1) e M em 4, 6, 8, 10, 12, 20 e 100.</item>
/// <item>Modificadores do termo, nesta ordem: <c>rX</c> (rerrola uma vez cada dado ≤ X), <c>!</c> (explode, até 10 vezes
/// por dado), <c>khX</c>/<c>klX</c> (mantém os X maiores/menores).</item>
/// <item>Só no <c>1d100</c>, sozinhos: <c>bX</c>/<c>pX</c> (X de 1 a 2 dados de bônus/penalidade do Call of Cthulhu: um d10
/// das unidades e 1 + X d10 das dezenas; fica a menor dezena no bônus e a maior na penalidade).</item>
/// <item>Inteiros, <c>+ - *</c> (binários) e parênteses, com a precedência normal.</item>
/// </list>
/// Limites: 100 caracteres, 50 dados antes das explosões e rerrolagens, 200 dados lançados.
/// </summary>
public static class FormulaDeDados
{
    public const int TamanhoMaximo = 100;
    public const int DadosMaximos = 50;
    public const int LancamentosMaximos = 200;
    public const int ExplosoesPorDado = 10;
    public const int DadosDeBonusMaximos = 2;

    /// <summary>
    /// d2 e d3 são do Call of Cthulhu (1D3 de dano, 1D2 de Sanidade); na tela, caem como um d6 com o mesmo número.
    /// </summary>
    public static readonly int[] Lados = [2, 3, 4, 6, 8, 10, 12, 20, 100];

    /// <summary>
    /// Lê a fórmula e aplica o modo: vantagem e desvantagem trocam o único 1d20 (sem modificadores) por 2d20kh1 ou
    /// 2d20kl1; os dados de bônus e de penalidade (até 2 de cada; um anula o outro) trocam o único 1d100 (sem
    /// modificadores) por 1d100bX ou 1d100pX. Erro de validação com a posição (1 = primeiro caractere da fórmula enviada)
    /// e o motivo.
    /// </summary>
    public static Resultado<FormulaInterpretada> Interpretar(string formula, ModoDaRolagem modo, int bonus = 0, int penalidade = 0)
    {
        if (formula.Length > TamanhoMaximo)
        {
            return ErrosDeRolagem.Formula(TamanhoMaximo + 1, $"A fórmula pode ter no máximo {TamanhoMaximo} caracteres.");
        }

        var (texto, posicoes) = Normalizar(formula);
        if (texto.Length == 0)
        {
            return ErrosDeRolagem.Formula(1, "A fórmula está vazia.");
        }

        try
        {
            var leitor = new Leitor(texto, posicoes, formula.Length);
            var raiz = leitor.Ler();
            var final = bonus > 0 || penalidade > 0
                ? AplicarBonus(leitor.Termos, texto, modo, bonus, penalidade)
                : AplicarModo(leitor.Termos, texto, modo);

            var total = 0;
            foreach (var termo in leitor.Termos.OfType<TermoDeDados>())
            {
                total += termo.Quantidade;
                if (total > DadosMaximos)
                {
                    throw new FormulaInvalida(termo.Posicao, $"A fórmula pode ter no máximo {DadosMaximos} dados.");
                }
            }

            return new FormulaInterpretada(raiz, leitor.Termos, final);
        }
        catch (FormulaInvalida invalida)
        {
            return ErrosDeRolagem.Formula(invalida.Posicao, invalida.Motivo);
        }
    }

    private static string AplicarModo(IReadOnlyList<NoDaFormula> termos, string texto, ModoDaRolagem modo)
    {
        if (modo == ModoDaRolagem.Normal)
        {
            return texto;
        }

        var d20 = termos.OfType<TermoDeDados>().Where(t => t.Quantidade == 1 && t.Lados == 20).ToList();
        if (d20.Count != 1 || d20[0].TemModificador)
        {
            throw new FormulaInvalida(
                d20.Count > 1 ? d20[1].Posicao : 1,
                "Vantagem e desvantagem precisam de exatamente um 1d20, sem modificadores, na fórmula.");
        }

        var termo = d20[0];
        termo.ManterUm(modo == ModoDaRolagem.Vantagem ? TipoDeManter.Maiores : TipoDeManter.Menores);
        return string.Concat(texto.AsSpan(0, termo.Inicio), termo.Notacao, texto.AsSpan(termo.Fim));
    }

    private static string AplicarBonus(IReadOnlyList<NoDaFormula> termos, string texto, ModoDaRolagem modo, int bonus, int penalidade)
    {
        if (modo != ModoDaRolagem.Normal)
        {
            throw new FormulaInvalida(1, "Use vantagem e desvantagem ou dados de bônus e de penalidade, não os dois.");
        }

        var d100 = termos.OfType<TermoDeDados>().Where(t => t.Quantidade == 1 && t.Lados == 100).ToList();
        if (d100.Count != 1 || d100[0].TemModificador)
        {
            throw new FormulaInvalida(
                d100.Count > 1 ? d100[1].Posicao : 1,
                "Dados de bônus e de penalidade precisam de exatamente um 1d100, sem modificadores, na fórmula.");
        }

        // Um dado de bônus anula um de penalidade.
        var termo = d100[0];
        var saldo = bonus - penalidade;
        termo.Bonus = Math.Max(saldo, 0);
        termo.Penalidade = Math.Max(-saldo, 0);
        return string.Concat(texto.AsSpan(0, termo.Inicio), termo.Notacao, texto.AsSpan(termo.Fim));
    }

    /// <summary>
    /// Sem espaços e em minúsculas, com a posição de cada caractere na fórmula enviada.
    /// </summary>
    private static (string Texto, int[] Posicoes) Normalizar(string formula)
    {
        var texto = new StringBuilder(formula.Length);
        var posicoes = new List<int>(formula.Length);
        for (var i = 0; i < formula.Length; i++)
        {
            if (!char.IsWhiteSpace(formula[i]))
            {
                texto.Append(char.ToLowerInvariant(formula[i]));
                posicoes.Add(i + 1);
            }
        }

        return (texto.ToString(), [.. posicoes]);
    }

    private sealed class Leitor(string texto, int[] posicoes, int tamanhoOriginal)
    {
        private int i;

        public List<NoDaFormula> Termos { get; } = [];

        private char Atual => i < texto.Length ? texto[i] : '\0';

        private int Posicao => i < posicoes.Length ? posicoes[i] : tamanhoOriginal + 1;

        public NoDaFormula Ler()
        {
            var raiz = Expressao();
            if (Atual != '\0')
            {
                throw new FormulaInvalida(
                    Posicao, Atual == ')' ? "Parêntese fechado sem ter sido aberto." : $"Esperava um operador (+, - ou *) e veio '{Atual}'.");
            }

            return raiz;
        }

        private NoDaFormula Expressao()
        {
            var esquerda = Produto();
            while (Atual is '+' or '-')
            {
                var (operador, posicao) = (Atual, Posicao);
                i++;
                esquerda = new OperacaoNaFormula(operador, esquerda, Produto(), posicao);
            }

            return esquerda;
        }

        private NoDaFormula Produto()
        {
            var esquerda = Fator();
            while (Atual == '*')
            {
                var posicao = Posicao;
                i++;
                esquerda = new OperacaoNaFormula('*', esquerda, Fator(), posicao);
            }

            return esquerda;
        }

        private NoDaFormula Fator()
        {
            switch (Atual)
            {
                case '\0':
                    throw new FormulaInvalida(Posicao, "A fórmula termina no meio: falta um número, um dado ou um parêntese.");
                case '(':
                    i++;
                    var dentro = Expressao();
                    if (Atual != ')')
                    {
                        throw new FormulaInvalida(Posicao, Atual == '\0' ? "Falta fechar o parêntese." : $"Esperava ')' e veio '{Atual}'.");
                    }

                    i++;
                    return dentro;
                case 'd':
                    return Dados(i, Posicao, null);
                case var c when char.IsAsciiDigit(c):
                    var (inicio, posicao) = (i, Posicao);
                    var numero = Numero();
                    if (Atual == 'd')
                    {
                        return Dados(inicio, posicao, numero);
                    }

                    var constante = new NumeroNaFormula(numero);
                    Termos.Add(constante);
                    return constante;
                default:
                    throw new FormulaInvalida(Posicao, $"Esperava um número, um dado ou '(' e veio '{Atual}'.");
            }
        }

        private TermoDeDados Dados(int inicio, int posicao, int? quantidade)
        {
            i++;
            if (!char.IsAsciiDigit(Atual))
            {
                throw new FormulaInvalida(Posicao, "Faltou o número de lados do dado (ex.: d20).");
            }

            var posicaoDosLados = Posicao;
            var lados = Numero();
            if (quantidade is < 1 or > DadosMaximos)
            {
                throw new FormulaInvalida(posicao, $"Cada termo pode ter de 1 a {DadosMaximos} dados.");
            }

            if (!Lados.Contains(lados))
            {
                throw new FormulaInvalida(posicaoDosLados, $"Não existe dado de {lados} lados. Use d2, d3, d4, d6, d8, d10, d12, d20 ou d100.");
            }

            var termo = new TermoDeDados(quantidade ?? 1, lados, posicao);
            var etapa = 0;
            while (Atual is 'r' or '!' or 'k' or 'b' or 'p')
            {
                var posicaoDoModificador = Posicao;
                var modificador = Atual;
                if (modificador is 'b' or 'p')
                {
                    if (lados != 100 || termo.Quantidade != 1 || etapa > 0)
                    {
                        throw new FormulaInvalida(
                            posicaoDoModificador, "Dados de bônus (bX) e de penalidade (pX) só valem num 1d100, sem outros modificadores.");
                    }

                    i++;
                    var quantosDeBonus = Parametro();
                    if (quantosDeBonus < 1 || quantosDeBonus > FormulaDeDados.DadosDeBonusMaximos)
                    {
                        throw new FormulaInvalida(
                            posicaoDoModificador, $"No bX e no pX, o X vai de 1 a {FormulaDeDados.DadosDeBonusMaximos}.");
                    }

                    if (modificador == 'b')
                    {
                        termo.Bonus = quantosDeBonus;
                    }
                    else
                    {
                        termo.Penalidade = quantosDeBonus;
                    }

                    if (Atual is 'r' or '!' or 'k' or 'b' or 'p')
                    {
                        throw new FormulaInvalida(Posicao, "Dados de bônus e de penalidade não se juntam com outros modificadores.");
                    }

                    break;
                }

                var novaEtapa = modificador switch { 'r' => 1, '!' => 2, _ => 3 };
                if (novaEtapa <= etapa)
                {
                    throw new FormulaInvalida(
                        posicaoDoModificador, "Modificadores fora de ordem ou repetidos: use rX, depois !, depois khX ou klX.");
                }

                etapa = novaEtapa;
                i++;
                switch (modificador)
                {
                    case 'r':
                        var ate = Parametro();
                        if (ate < 1 || ate >= lados)
                        {
                            throw new FormulaInvalida(posicaoDoModificador, $"No rX, o X vai de 1 a {lados - 1}.");
                        }

                        termo.RerrolaAte = ate;
                        break;
                    case '!':
                        termo.Explode = true;
                        break;
                    default:
                        var tipo = Atual switch
                        {
                            'h' => TipoDeManter.Maiores,
                            'l' => TipoDeManter.Menores,
                            _ => throw new FormulaInvalida(Posicao, "Use kh (manter os maiores) ou kl (manter os menores)."),
                        };
                        i++;
                        var quantos = Parametro();
                        if (quantos < 1 || quantos > termo.Quantidade)
                        {
                            throw new FormulaInvalida(posicaoDoModificador, $"No khX e no klX, o X vai de 1 a {termo.Quantidade}.");
                        }

                        termo.Manter = new ManterDados(tipo, quantos);
                        break;
                }
            }

            termo.Inicio = inicio;
            termo.Fim = i;
            Termos.Add(termo);
            return termo;
        }

        private int Parametro() =>
            char.IsAsciiDigit(Atual) ? Numero() : throw new FormulaInvalida(Posicao, "Faltou o número depois do modificador.");

        private int Numero()
        {
            var (inicio, posicao) = (i, Posicao);
            while (char.IsAsciiDigit(Atual))
            {
                i++;
            }

            return int.TryParse(texto.AsSpan(inicio, i - inicio), NumberStyles.None, CultureInfo.InvariantCulture, out var numero)
                ? numero
                : throw new FormulaInvalida(posicao, "Número grande demais.");
        }
    }
}

/// <summary>
/// Falha ao ler ou rolar a fórmula; vira o 400 com a posição e o motivo.
/// </summary>
internal sealed class FormulaInvalida(int posicao, string motivo) : Exception(motivo)
{
    public int Posicao { get; } = posicao;

    public string Motivo { get; } = motivo;
}

public abstract class NoDaFormula;

public sealed class NumeroNaFormula(int valor) : NoDaFormula
{
    public int Valor { get; } = valor;
}

public sealed class OperacaoNaFormula(char operador, NoDaFormula esquerda, NoDaFormula direita, int posicao) : NoDaFormula
{
    public char Operador { get; } = operador;

    public NoDaFormula Esquerda { get; } = esquerda;

    public NoDaFormula Direita { get; } = direita;

    public int Posicao { get; } = posicao;
}

public enum TipoDeManter
{
    Maiores,
    Menores,
}

public sealed record ManterDados(TipoDeManter Tipo, int Quantidade);

public sealed class TermoDeDados(int quantidade, int lados, int posicao) : NoDaFormula
{
    public int Quantidade { get; private set; } = quantidade;

    public int Lados { get; } = lados;

    /// <summary>
    /// Posição do termo na fórmula enviada (1 = primeiro caractere).
    /// </summary>
    public int Posicao { get; } = posicao;

    public int? RerrolaAte { get; set; }

    public bool Explode { get; set; }

    public ManterDados? Manter { get; set; }

    /// <summary>
    /// Dados de bônus do d100 (Call of Cthulhu): dezenas a mais, fica a menor.
    /// </summary>
    public int Bonus { get; set; }

    /// <summary>
    /// Dados de penalidade do d100: dezenas a mais, fica a maior.
    /// </summary>
    public int Penalidade { get; set; }

    /// <summary>
    /// Onde o termo começa e termina na fórmula normalizada.
    /// </summary>
    internal int Inicio { get; set; }

    internal int Fim { get; set; }

    public bool TemModificador => RerrolaAte is not null || Explode || Manter is not null || Bonus > 0 || Penalidade > 0;

    public string Notacao =>
        $"{Quantidade}d{Lados}"
        + (RerrolaAte is { } ate ? $"r{ate}" : string.Empty)
        + (Explode ? "!" : string.Empty)
        + (Manter is { } manter ? $"k{(manter.Tipo == TipoDeManter.Maiores ? 'h' : 'l')}{manter.Quantidade}" : string.Empty)
        + (Bonus > 0 ? $"b{Bonus}" : string.Empty)
        + (Penalidade > 0 ? $"p{Penalidade}" : string.Empty);

    /// <summary>
    /// Vantagem ou desvantagem: 1d20 vira 2d20kh1 ou 2d20kl1.
    /// </summary>
    internal void ManterUm(TipoDeManter tipo)
    {
        Quantidade = 2;
        Manter = new ManterDados(tipo, 1);
    }
}

/// <param name="Termos">Os termos de dado e os números, na ordem em que aparecem.</param>
/// <param name="Final">Como vai ser rolada: sem espaços, em minúsculas e com o modo aplicado.</param>
public sealed record FormulaInterpretada(NoDaFormula Raiz, IReadOnlyList<NoDaFormula> Termos, string Final)
{
    /// <summary>
    /// Sorteia os dados na ordem da fórmula. Erro de validação se passar de 200 dados lançados ou se o total não couber
    /// num inteiro.
    /// </summary>
    public Resultado<FormulaRolada> Rolar(IDados dados)
    {
        var rolador = new Rolador(dados);
        try
        {
            var total = rolador.Avaliar(Raiz);
            IReadOnlyList<object> resultados =
            [
                .. Termos.Select(termo => termo switch
                {
                    NumeroNaFormula numero => (object)new ConstanteRolada(numero.Valor),
                    TermoDeDados dado => rolador.Rolados[dado],
                    _ => throw new InvalidOperationException("Termo desconhecido."),
                }),
            ];
            return new FormulaRolada(resultados, total);
        }
        catch (FormulaInvalida invalida)
        {
            return ErrosDeRolagem.Formula(invalida.Posicao, invalida.Motivo);
        }
    }

    private sealed class Rolador(IDados dados)
    {
        private int lancados;

        public Dictionary<TermoDeDados, TermoRolado> Rolados { get; } = [];

        public int Avaliar(NoDaFormula no)
        {
            switch (no)
            {
                case NumeroNaFormula numero:
                    return numero.Valor;
                case TermoDeDados termo:
                    var rolado = Rolar(termo);
                    Rolados[termo] = rolado;
                    return rolado.Subtotal;
                case OperacaoNaFormula operacao:
                    var esquerda = Avaliar(operacao.Esquerda);
                    var direita = Avaliar(operacao.Direita);
                    try
                    {
                        return operacao.Operador switch
                        {
                            '+' => checked(esquerda + direita),
                            '-' => checked(esquerda - direita),
                            _ => checked(esquerda * direita),
                        };
                    }
                    catch (OverflowException)
                    {
                        throw new FormulaInvalida(operacao.Posicao, "O resultado passa do limite.");
                    }

                default:
                    throw new InvalidOperationException("Nó desconhecido.");
            }
        }

        private TermoRolado Rolar(TermoDeDados termo)
        {
            if (termo.Bonus > 0 || termo.Penalidade > 0)
            {
                return RolarComBonus(termo);
            }

            var rolados = new List<DadoRolado>();
            for (var n = 0; n < termo.Quantidade; n++)
            {
                var dado = new DadoRolado(Lancar(termo));
                if (termo.RerrolaAte is { } ate && dado.Valor <= ate)
                {
                    dado = dado with { Valor = Lancar(termo), Rerrolado = true, ValorAntes = dado.Valor };
                }

                rolados.Add(dado);
                var ultimo = dado.Valor;
                for (var explosoes = 0; termo.Explode && ultimo == termo.Lados && explosoes < FormulaDeDados.ExplosoesPorDado; explosoes++)
                {
                    ultimo = Lancar(termo);
                    rolados.Add(new DadoRolado(ultimo) { Explodido = true });
                }
            }

            if (termo.Manter is { } manter)
            {
                var ordem = rolados.Select((dado, indice) => (dado.Valor, Indice: indice));
                ordem = manter.Tipo == TipoDeManter.Maiores
                    ? ordem.OrderByDescending(d => d.Valor).ThenBy(d => d.Indice)
                    : ordem.OrderBy(d => d.Valor).ThenBy(d => d.Indice);
                foreach (var (_, indice) in ordem.Skip(manter.Quantidade).ToList())
                {
                    rolados[indice] = rolados[indice] with { Descartado = true };
                }
            }

            return new TermoRolado(termo.Notacao, termo.Lados, rolados, rolados.Where(d => !d.Descartado).Sum(d => d.Valor));
        }

        /// <summary>
        /// O d100 com dados de bônus ou de penalidade: um d10 das unidades (0 a 9) e 1 + X d10 das dezenas (00 a 90). Cada
        /// dado do resultado é uma dezena somada às unidades ("00" com "0" vale 100); fica o menor no bônus e o maior na
        /// penalidade, e os outros saem descartados. As unidades são lançadas primeiro.
        /// </summary>
        private TermoRolado RolarComBonus(TermoDeDados termo)
        {
            var unidades = Lancar(termo, 10) - 1;
            var rolados = new List<DadoRolado>();
            for (var n = 0; n < 1 + termo.Bonus + termo.Penalidade; n++)
            {
                var dezena = (Lancar(termo, 10) - 1) * 10;
                rolados.Add(new DadoRolado(dezena + unidades == 0 ? 100 : dezena + unidades));
            }

            var ordem = rolados.Select((dado, indice) => (dado.Valor, Indice: indice));
            var fica = (termo.Bonus > 0 ? ordem.OrderBy(d => d.Valor) : ordem.OrderByDescending(d => d.Valor))
                .ThenBy(d => d.Indice)
                .First()
                .Indice;
            rolados = [.. rolados.Select((dado, indice) => indice == fica ? dado : dado with { Descartado = true })];

            return new TermoRolado(termo.Notacao, termo.Lados, rolados, rolados[fica].Valor)
            {
                Bonus = termo.Bonus > 0 ? termo.Bonus : null,
                Penalidade = termo.Penalidade > 0 ? termo.Penalidade : null,
            };
        }

        private int Lancar(TermoDeDados termo, int lados)
        {
            if (++lancados > FormulaDeDados.LancamentosMaximos)
            {
                throw new FormulaInvalida(termo.Posicao, $"A rolagem passou de {FormulaDeDados.LancamentosMaximos} dados lançados.");
            }

            return dados.Rolar(lados);
        }

        private int Lancar(TermoDeDados termo)
        {
            if (++lancados > FormulaDeDados.LancamentosMaximos)
            {
                throw new FormulaInvalida(termo.Posicao, $"A rolagem passou de {FormulaDeDados.LancamentosMaximos} dados lançados.");
            }

            return dados.Rolar(termo.Lados);
        }
    }
}

/// <param name="Resultados"><see cref="TermoRolado"/> e <see cref="ConstanteRolada"/>, na ordem da fórmula.</param>
public sealed record FormulaRolada(IReadOnlyList<object> Resultados, int Total);

/// <param name="Dados">Na ordem em que foram lançados (as explosões logo depois do dado que explodiu), para o 3D cair nos
/// mesmos números.</param>
/// <param name="Dados">No d100 com bônus ou penalidade, um por dado de dezena, já somado às unidades (que são as mesmas em
/// todos); só um não sai descartado.</param>
public sealed record TermoRolado(
    string Notacao, int Lados, [property: JsonPropertyName("dice")] IReadOnlyList<DadoRolado> Dados, int Subtotal)
{
    /// <summary>
    /// Dados de bônus do d100 (Call of Cthulhu); só aparece quando há.
    /// </summary>
    [JsonPropertyName("bonusDice")]
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? Bonus { get; init; }

    /// <summary>
    /// Dados de penalidade do d100; só aparece quando há.
    /// </summary>
    [JsonPropertyName("penaltyDice")]
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? Penalidade { get; init; }
}

public sealed record ConstanteRolada(int Constante);

public sealed record DadoRolado(int Valor)
{
    public bool Descartado { get; init; }

    /// <summary>
    /// Lançado por uma explosão (o dado anterior tirou o máximo).
    /// </summary>
    public bool Explodido { get; init; }

    public bool Rerrolado { get; init; }

    /// <summary>
    /// Só no rerrolado: o valor que saiu primeiro.
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? ValorAntes { get; init; }
}
