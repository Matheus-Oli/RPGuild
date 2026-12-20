using RPGuild.Application.Fichas;

namespace RPGuild.UnitTests.Fichas;

/// <summary>A iguaria do Gourmet que vai para a ficha de um aliado (Atlas Natural Fantasy, p. 150).</summary>
public class IguariasRecebidasTests
{
    private static IguariaRequest Pedido(params EfeitoDeIguariaRequest[] efeitos) =>
        new("Cozinheira", 12, false, efeitos);

    [Fact]
    public void Valida_ComEfeitosDoD12()
    {
        Assert.True(IguariasRecebidas.Valida(Pedido(new EfeitoDeIguariaRequest(3, null), new EfeitoDeIguariaRequest(1, "poisoned"))));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(13)]
    public void Recusa_EfeitoForaDoD12(int efeito)
    {
        Assert.False(IguariasRecebidas.Valida(Pedido(new EfeitoDeIguariaRequest(efeito, null))));
    }

    [Fact]
    public void Recusa_SemEfeitoOuComMaisDeSeis()
    {
        Assert.False(IguariasRecebidas.Valida(Pedido()));
        Assert.False(IguariasRecebidas.Valida(Pedido(Enumerable.Repeat(new EfeitoDeIguariaRequest(3, null), 7).ToArray())));
    }

    [Fact]
    public void Recusa_SemQuemPreparouOuNivelInvalido()
    {
        Assert.False(IguariasRecebidas.Valida(new IguariaRequest(" ", 12, false, [new(3, null)])));
        Assert.False(IguariasRecebidas.Valida(new IguariaRequest("Cozinheira", 4, false, [new(3, null)])));
    }
}
