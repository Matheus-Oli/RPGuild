using FluentValidation.TestHelper;
using RPGuild.Application.Rolagens;
using RPGuild.Domain.Rolagens;

namespace RPGuild.UnitTests.Rolagens;

/// <summary>
/// Passo 5 do Call of Cthulhu: d2 e d3, a dificuldade gravada no teste da ficha e o combate no pedido do mestre.
/// </summary>
public class CombateDoCocTests
{
    private readonly RolarRequestValidator rolar = new();
    private readonly CriarPedidoDeTesteRequestValidator pedir = new();

    [Theory]
    [InlineData("1d3")]
    [InlineData("1d2")]
    [InlineData("1d10+1d3")]
    public void D2ED3_SaoDadosValidos(string formula)
    {
        Assert.True(FormulaDeDados.Interpretar(formula, ModoDaRolagem.Normal).Sucesso);
    }

    [Theory]
    [InlineData("hard", 50, true)]
    [InlineData("extreme", 50, true)]
    [InlineData("regular", 50, true)]
    [InlineData("impossible", 50, false)]
    [InlineData("hard", null, false)]
    public void Dificuldade_SoComValorESoAsTres(string dificuldade, int? alvo, bool valida)
    {
        var request = new RolarRequest(
            null, "character", null, "1d100", null, null, new TesteDaRolagemRequest("attack", "arma-1", alvo, Dificuldade: dificuldade));
        var resultado = rolar.TestValidate(request);
        Assert.Equal(valida, resultado.IsValid);
    }

    [Fact]
    public void Combate_PrecisaDoOutroLado()
    {
        var semOposto = new CriarPedidoDeTesteRequest(
            new TesteDoPedidoRequest("skill", "fightingBrawl", "Ataque", Combate: "attacker"), [Guid.NewGuid()], null);
        Assert.False(pedir.TestValidate(semOposto).IsValid);
    }

    [Theory]
    [InlineData("attacker", true)]
    [InlineData("defender", true)]
    [InlineData("referee", false)]
    public void Combate_SoAtacanteOuDefensor(string papel, bool valido)
    {
        var request = new CriarPedidoDeTesteRequest(
            new TesteDoPedidoRequest(
                "skill", "fightingBrawl", "Ataque", Oposto: new LadoOpostoDoPedido(Guid.NewGuid(), "skill", "dodge", "Defesa"), Combate: papel),
            [Guid.NewGuid()],
            null);
        Assert.Equal(valido, pedir.TestValidate(request).IsValid);
    }

    [Fact]
    public void Ataque_NaoSeForca_MasAceitaSorte()
    {
        Assert.Contains("attack", RegrasDeRolagem.TestesSemForcar);
        Assert.DoesNotContain("attack", RegrasDeRolagem.TestesSemForcarNemSorte);
    }
}
