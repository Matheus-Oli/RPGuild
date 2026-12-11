using System.Text.Json;
using RPGuild.Application.Rolagens;
using RPGuild.Domain.Rolagens;

namespace RPGuild.UnitTests.Rolagens;

public class D100DoCocTests
{
    /// <summary>
    /// Devolve os valores na ordem (cada um de 1 ao número de lados).
    /// </summary>
    private sealed class DadosFixos(params int[] valores) : IDados
    {
        private int i;

        public int Rolar(int lados) => valores[i++];
    }

    private static FormulaRolada Rolar(string formula, int bonus, int penalidade, params int[] dados)
    {
        var interpretada = FormulaDeDados.Interpretar(formula, ModoDaRolagem.Normal, bonus, penalidade);
        Assert.True(interpretada.Sucesso, interpretada.Erro?.Detalhe);
        var rolada = interpretada.Valor!.Rolar(new DadosFixos(dados));
        Assert.True(rolada.Sucesso);
        return rolada.Valor!;
    }

    [Fact]
    public void Bonus_FicaAMenorDezena()
    {
        // Unidades: d10 = 4 → 3. Dezenas: d10 = 6 → 50 e d10 = 2 → 10.
        var rolada = Rolar("1d100", 1, 0, 4, 6, 2);

        Assert.Equal(13, rolada.Total);
        var termo = Assert.IsType<TermoRolado>(Assert.Single(rolada.Resultados));
        Assert.Equal("1d100b1", termo.Notacao);
        Assert.Equal([53, 13], termo.Dados.Select(d => d.Valor));
        Assert.Equal([true, false], termo.Dados.Select(d => d.Descartado));
        Assert.Equal(1, termo.Bonus);
    }

    [Fact]
    public void Penalidade_FicaAMaiorDezena_E00Com0Vale100()
    {
        // Unidades: d10 = 1 → 0. Dezenas: 30, 00 (com 0 = 100) e 70.
        var rolada = Rolar("1d100", 0, 2, 1, 4, 1, 8);

        Assert.Equal(100, rolada.Total);
        var termo = Assert.IsType<TermoRolado>(Assert.Single(rolada.Resultados));
        Assert.Equal("1d100p2", termo.Notacao);
        Assert.Equal([30, 100, 70], termo.Dados.Select(d => d.Valor));
    }

    [Fact]
    public void BonusEPenalidade_SeAnulam()
    {
        var interpretada = FormulaDeDados.Interpretar("1d100", ModoDaRolagem.Normal, 2, 1);

        Assert.Equal("1d100b1", interpretada.Valor!.Final);
        Assert.Equal("1d100", FormulaDeDados.Interpretar("1d100", ModoDaRolagem.Normal, 1, 1).Valor!.Final);
    }

    [Theory]
    [InlineData("1d20", 1, 0)]
    [InlineData("2d100", 1, 0)]
    [InlineData("1d100", 3, 0)]
    public void Bonus_SemUm1d100OuDemais_DaErro(string formula, int bonus, int penalidade)
    {
        if (bonus > FormulaDeDados.DadosDeBonusMaximos)
        {
            Assert.True(FormulaDeDados.Interpretar("1d100b3", ModoDaRolagem.Normal).Erro is not null);
            return;
        }

        Assert.False(FormulaDeDados.Interpretar(formula, ModoDaRolagem.Normal, bonus, penalidade).Sucesso);
    }

    [Fact]
    public void Bonus_ComVantagem_DaErro()
    {
        Assert.False(FormulaDeDados.Interpretar("1d100", ModoDaRolagem.Vantagem, 1, 0).Sucesso);
    }

    [Fact]
    public void NotacaoNaFormula_RolaIgual()
    {
        var rolada = Rolar("1d100b2", 0, 0, 10, 1, 5, 9);

        // Unidades 9; dezenas 00, 40 e 80: fica 09.
        Assert.Equal(9, rolada.Total);
    }

    [Fact]
    public void TermoComBonus_SaiNoJsonComOsDados()
    {
        var rolada = Rolar("1d100", 1, 0, 4, 6, 2);
        var json = JsonSerializer.Serialize(rolada.Resultados, RegrasDeRolagem.Json);

        Assert.Contains("\"bonusDice\":1", json);
        Assert.DoesNotContain("penaltyDice", json);
    }

    [Theory]
    [InlineData(1, 10, NivelDeSucesso.Critico)]
    [InlineData(100, 99, NivelDeSucesso.Desastre)]
    [InlineData(96, 49, NivelDeSucesso.Desastre)]
    [InlineData(96, 50, NivelDeSucesso.Fracasso)]
    [InlineData(96, 97, NivelDeSucesso.Normal)]
    [InlineData(10, 50, NivelDeSucesso.Extremo)]
    [InlineData(11, 50, NivelDeSucesso.Dificil)]
    [InlineData(25, 50, NivelDeSucesso.Dificil)]
    [InlineData(26, 50, NivelDeSucesso.Normal)]
    [InlineData(51, 50, NivelDeSucesso.Fracasso)]
    public void Nivel(int rolado, int valor, string esperado)
    {
        Assert.Equal(esperado, NivelDeSucesso.Calcular(rolado, valor));
    }

    [Fact]
    public void Sorte_NuncaViraCritico()
    {
        Assert.Equal(NivelDeSucesso.Extremo, NivelDeSucesso.ComSorte(20, 50, 19));
        Assert.Equal(NivelDeSucesso.Normal, NivelDeSucesso.ComSorte(60, 50, 10));
    }
}
