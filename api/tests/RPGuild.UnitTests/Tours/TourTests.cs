using RPGuild.Domain.Tours;

namespace RPGuild.UnitTests.Tours;

public class TourTests
{
    [Theory]
    [InlineData("character")]
    [InlineData("character_coc")]
    [InlineData("character_fu")]
    [InlineData("campaign_gm")]
    [InlineData("campaign_player")]
    [InlineData("schedule")]
    public void EhValido_TourDaLista_RetornaTrue(string tour)
    {
        // Act
        var valido = Tour.EhValido(tour);

        // Assert
        valido.ShouldBeTrue();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void EhValido_Vazio_RetornaFalse(string? tour)
    {
        // Act
        var valido = Tour.EhValido(tour);

        // Assert
        valido.ShouldBeFalse();
    }

    [Fact]
    public void EhValido_Desconhecido_RetornaFalse()
    {
        // Act
        var valido = Tour.EhValido("inventario");

        // Assert
        valido.ShouldBeFalse();
    }

    [Theory]
    [InlineData("Ficha")]
    [InlineData("FICHA")]
    [InlineData("Agenda")]
    [InlineData("CAMPANHA_MESTRE")]
    public void EhValido_CaixaDiferente_RetornaFalse(string tour)
    {
        // Act
        var valido = Tour.EhValido(tour);

        // Assert
        valido.ShouldBeFalse();
    }

    [Theory]
    [InlineData(1)]
    [InlineData(2)]
    public void VersaoEhValida_MaiorOuIgualAUm_RetornaTrue(int versao)
    {
        // Act
        var valida = Tour.VersaoEhValida(versao);

        // Assert
        valida.ShouldBeTrue();
    }

    [Fact]
    public void VersaoEhValida_Zero_RetornaFalse()
    {
        // Act
        var valida = Tour.VersaoEhValida(0);

        // Assert
        valida.ShouldBeFalse();
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(-10)]
    public void VersaoEhValida_Negativo_RetornaFalse(int versao)
    {
        // Act
        var valida = Tour.VersaoEhValida(versao);

        // Assert
        valida.ShouldBeFalse();
    }
}
