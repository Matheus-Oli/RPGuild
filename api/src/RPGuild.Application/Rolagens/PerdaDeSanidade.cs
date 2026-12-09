using System.Text.Json.Serialization;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// A perda de Sanidade do Call of Cthulhu (7ª edição), no formato do livro: "sucesso/fracasso", como "1/1d6", "0/1d3" ou
/// "1d4/1d10". Cada lado é um número ou uma fórmula de dados. Vai junto do teste de Sanidade: o servidor rola o lado do
/// nível (passou: o da esquerda; falhou: o da direita; desastre: o máximo da direita) e, se a perda for de 5 ou mais e o
/// front mandar a INT, rola também o teste de INT da insanidade temporária. O front só desconta da ficha.
/// </summary>
public static class PerdaDeSanidade
{
    public const int TamanhoMaximo = 40;

    /// <summary>
    /// Perder isto ou mais de uma vez pede o teste de INT (passar nele causa a insanidade temporária).
    /// </summary>
    public const int PerdaQuePedeInt = 5;

    /// <summary>
    /// O texto sem espaços e em minúsculas ("1/1D4 + 1" vira "1/1d4+1"), ou null se não for "lado/lado" com duas fórmulas
    /// válidas.
    /// </summary>
    public static string? Normalizar(string? texto)
    {
        if (string.IsNullOrWhiteSpace(texto) || texto.Length > TamanhoMaximo)
        {
            return null;
        }

        var limpo = string.Concat(texto.Where(c => !char.IsWhiteSpace(c))).ToLowerInvariant();
        var partes = limpo.Split('/');
        return partes is [{ Length: > 0 } sucesso, { Length: > 0 } fracasso]
            && FormulaDeDados.Interpretar(sucesso, ModoDaRolagem.Normal).Sucesso
            && FormulaDeDados.Interpretar(fracasso, ModoDaRolagem.Normal).Sucesso
                ? limpo
                : null;
    }

    /// <summary>
    /// Rola a perda do nível do teste de Sanidade. <paramref name="alvoDeInt"/>: a INT do investigador, para o teste de
    /// INT quando a perda for de 5 ou mais (sem ela, o front pede o teste à parte).
    /// </summary>
    public static PerdaDeSanidadeResponse? Rolar(string texto, string nivel, int? alvoDeInt, IDados dados)
    {
        var normalizada = Normalizar(texto);
        if (normalizada is null)
        {
            return null;
        }

        var partes = normalizada.Split('/');
        var passou = NivelDeSucesso.Passou(nivel);
        var maxima = nivel == NivelDeSucesso.Desastre;
        var lado = passou ? partes[0] : partes[1];
        var rolada = FormulaDeDados.Interpretar(lado, ModoDaRolagem.Normal).Valor!.Rolar(maxima ? new DadosNoMaximo() : dados);
        if (!rolada.Sucesso)
        {
            return null;
        }

        var pontos = Math.Max(0, rolada.Valor!.Total);
        IReadOnlyList<int> valores =
        [
            .. rolada.Valor.Resultados.OfType<TermoRolado>().SelectMany(t => t.Dados.Where(d => !d.Descartado).Select(d => d.Valor)),
        ];

        TesteDeIntResponse? testeDeInt = null;
        if (pontos >= PerdaQuePedeInt && alvoDeInt is { } inteligencia)
        {
            var d100 = dados.Rolar(100);
            testeDeInt = new TesteDeIntResponse(inteligencia, d100, NivelDeSucesso.Calcular(d100, inteligencia));
        }

        return new PerdaDeSanidadeResponse(normalizada, lado, pontos, valores, maxima ? true : null, testeDeInt);
    }

    /// <summary>
    /// Todo dado tira o máximo: a perda do desastre.
    /// </summary>
    private sealed class DadosNoMaximo : IDados
    {
        public int Rolar(int lados) => lados;
    }
}

/// <summary>
/// A perda de Sanidade rolada junto do teste.
/// </summary>
/// <param name="Formula">A perda pedida, normalizada ("1/1d6").</param>
/// <param name="Lado">O lado que valeu ("1" no sucesso, "1d6" no fracasso).</param>
/// <param name="Pontos">Quanto perdeu.</param>
/// <param name="Dados">Os dados que contaram, na ordem.</param>
/// <param name="Maxima">Desastre: perdeu o máximo do fracasso.</param>
/// <param name="TesteDeInt">Perdeu 5 ou mais: o teste de INT (passar nele causa a insanidade temporária).</param>
public sealed record PerdaDeSanidadeResponse(
    [property: JsonPropertyName("formula")] string Formula,
    [property: JsonPropertyName("applied")] string Lado,
    [property: JsonPropertyName("amount")] int Pontos,
    [property: JsonPropertyName("dice")] IReadOnlyList<int> Dados,
    [property: JsonPropertyName("max"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? Maxima = null,
    [property: JsonPropertyName("intCheck"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] TesteDeIntResponse? TesteDeInt = null);

/// <param name="Alvo">A INT.</param>
/// <param name="Rolado">O d100.</param>
/// <param name="Nivel">O nível de sucesso.</param>
public sealed record TesteDeIntResponse(
    [property: JsonPropertyName("target")] int Alvo,
    [property: JsonPropertyName("rolled")] int Rolado,
    [property: JsonPropertyName("level")] string Nivel);
