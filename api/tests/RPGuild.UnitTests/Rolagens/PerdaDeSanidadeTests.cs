using RPGuild.Application.Rolagens;

namespace RPGuild.UnitTests.Rolagens;

public class PerdaDeSanidadeTests
{
    private sealed class DadosFixos(params int[] valores) : IDados
    {
        private int i;

        public int Rolar(int lados) => valores[i++];
    }

    [Theory]
    [InlineData("1/1d6", "1/1d6")]
    [InlineData(" 1/1D4 + 1 ", "1/1d4+1")]
    [InlineData("1d10/1d100", "1d10/1d100")]
    [InlineData("1d6", null)]
    [InlineData("1/", null)]
    [InlineData("1/1d6/2", null)]
    [InlineData("a/b", null)]
    public void Normalizar(string texto, string? esperado) => Assert.Equal(esperado, PerdaDeSanidade.Normalizar(texto));

    [Fact]
    public void Sucesso_PerdeOLadoDaEsquerda()
    {
        var perda = PerdaDeSanidade.Rolar("1/1d6", NivelDeSucesso.Normal, 60, new DadosFixos())!;

        Assert.Equal("1", perda.Lado);
        Assert.Equal(1, perda.Pontos);
        Assert.Null(perda.TesteDeInt);
    }

    [Fact]
    public void Fracasso_RolaODaDireita_ECom5OuMaisRolaAInt()
    {
        // 1d6 = 5; depois o d100 da INT = 30 (INT 60: sucesso Difícil).
        var perda = PerdaDeSanidade.Rolar("0/1d6", NivelDeSucesso.Fracasso, 60, new DadosFixos(5, 30))!;

        Assert.Equal("1d6", perda.Lado);
        Assert.Equal(5, perda.Pontos);
        Assert.Equal([5], perda.Dados);
        Assert.Equal(new TesteDeIntResponse(60, 30, NivelDeSucesso.Dificil), perda.TesteDeInt);
    }

    [Fact]
    public void Desastre_PerdeOMaximo()
    {
        var perda = PerdaDeSanidade.Rolar("1/1d4+1", NivelDeSucesso.Desastre, null, new DadosFixos())!;

        Assert.Equal(5, perda.Pontos);
        Assert.True(perda.Maxima);
        Assert.Null(perda.TesteDeInt);
    }
}
