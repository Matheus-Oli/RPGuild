using FluentValidation.TestHelper;
using RPGuild.Application.Rolagens;

namespace RPGuild.UnitTests.Rolagens;

/// <summary>
/// O mestre pede dados livres: a chave do teste é a fórmula.
/// </summary>
public class PedidoDeDadosLivresTests
{
    private readonly CriarPedidoDeTesteRequestValidator pedir = new();

    [Theory]
    [InlineData("2d6+3", true)]
    [InlineData("1D20 - 1", true)]
    [InlineData("1d100", true)]
    [InlineData("7", false)]
    [InlineData("2d7", false)]
    [InlineData("dex+ins", false)]
    public void Chave_PrecisaSerUmaFormulaComDado(string formula, bool valida)
    {
        Assert.Equal(valida, pedir.TestValidate(Pedido(new TesteDoPedidoRequest("free", formula, formula), 15)).IsValid);
    }

    [Fact]
    public void Formula_FicaSemEspacosEEmMinusculas()
    {
        Assert.Equal("1d20-1", RegrasDaBandeja.FormulaLivre("1D20 - 1"));
    }

    [Fact]
    public void NaoLevaOQueEDosOutrosTestes()
    {
        var livre = new TesteDoPedidoRequest("free", "2d6", "2d6");
        Assert.False(pedir.TestValidate(Pedido(livre with { Dificuldade = "hard" })).IsValid);
        Assert.False(pedir.TestValidate(Pedido(livre with { DificuldadeNumerica = 10 })).IsValid);
        Assert.False(pedir.TestValidate(Pedido(livre with { Segundo = new TesteSimplesDoPedido("skill", "stealth", "Furtividade") })).IsValid);
        Assert.False(pedir.TestValidate(Pedido(
            new TesteDoPedidoRequest("skill", "stealth", "Furtividade", Oposto: new LadoOpostoDoPedido(Guid.NewGuid(), "free", "2d6", "2d6")))).IsValid);
    }

    private static CriarPedidoDeTesteRequest Pedido(TesteDoPedidoRequest teste, int? cd = null) => new(teste, [Guid.NewGuid()], cd);
}
