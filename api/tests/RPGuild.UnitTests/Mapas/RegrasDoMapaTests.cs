using RPGuild.Application.Mapas;

namespace RPGuild.UnitTests.Mapas;

public class RegrasDoMapaTests
{
    private static readonly Guid Mestre = Guid.NewGuid();
    private static readonly Guid Jogador = Guid.NewGuid();
    private static readonly Guid OutroJogador = Guid.NewGuid();

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void PodeColocarOuMover_JogadorNaFichaDele_Pode(bool jaColocado) =>
        RegrasDoMapa.PodeColocarOuMover(Jogador, Mestre, donoDaFicha: Jogador, jaColocado).ShouldBeTrue();

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void PodeColocarOuMover_JogadorNaFichaDeOutroJogador_NaoPode(bool jaColocado) =>
        RegrasDoMapa.PodeColocarOuMover(Jogador, Mestre, donoDaFicha: OutroJogador, jaColocado).ShouldBeFalse();

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void PodeColocarOuMover_JogadorNoNpc_NaoPode(bool jaColocado) =>
        RegrasDoMapa.PodeColocarOuMover(Jogador, Mestre, donoDaFicha: Mestre, jaColocado).ShouldBeFalse();

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void PodeColocarOuMover_MestreNoNpcDele_Pode(bool jaColocado) =>
        RegrasDoMapa.PodeColocarOuMover(Mestre, Mestre, donoDaFicha: Mestre, jaColocado).ShouldBeTrue();

    [Fact]
    public void PodeColocarOuMover_MestreColocandoNaFichaDoJogador_NaoPode() =>
        RegrasDoMapa.PodeColocarOuMover(Mestre, Mestre, donoDaFicha: Jogador, jaColocado: false).ShouldBeFalse();

    [Fact]
    public void PodeColocarOuMover_MestreMovendoAlfineteDoJogador_Pode() =>
        RegrasDoMapa.PodeColocarOuMover(Mestre, Mestre, donoDaFicha: Jogador, jaColocado: true).ShouldBeTrue();

    [Fact]
    public void PodeRemover_DonoDaFicha_Pode() =>
        RegrasDoMapa.PodeRemover(Jogador, Mestre, donoDaFicha: Jogador).ShouldBeTrue();

    [Fact]
    public void PodeRemover_MestreNaFichaDoJogador_Pode() =>
        RegrasDoMapa.PodeRemover(Mestre, Mestre, donoDaFicha: Jogador).ShouldBeTrue();

    [Fact]
    public void PodeRemover_JogadorNaFichaDeOutroJogador_NaoPode() =>
        RegrasDoMapa.PodeRemover(Jogador, Mestre, donoDaFicha: OutroJogador).ShouldBeFalse();

    [Fact]
    public void PodeRemover_JogadorNoNpc_NaoPode() =>
        RegrasDoMapa.PodeRemover(Jogador, Mestre, donoDaFicha: Mestre).ShouldBeFalse();

    [Fact]
    public void PodeMover_Jogador_SoOsDele()
    {
        RegrasDoMapa.PodeMover(Jogador, Mestre, donoDaFicha: Jogador).ShouldBeTrue();
        RegrasDoMapa.PodeMover(Jogador, Mestre, donoDaFicha: OutroJogador).ShouldBeFalse();
        RegrasDoMapa.PodeMover(Jogador, Mestre, donoDaFicha: Mestre).ShouldBeFalse();
    }

    [Fact]
    public void PodeMover_Mestre_Todos()
    {
        RegrasDoMapa.PodeMover(Mestre, Mestre, donoDaFicha: Jogador).ShouldBeTrue();
        RegrasDoMapa.PodeMover(Mestre, Mestre, donoDaFicha: Mestre).ShouldBeTrue();
    }
}
