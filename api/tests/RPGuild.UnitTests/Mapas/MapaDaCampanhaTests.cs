using RPGuild.Domain.Mapas;

namespace RPGuild.UnitTests.Mapas;

public class MapaDaCampanhaTests
{
    private static readonly DateTimeOffset Criado = new(2026, 12, 1, 10, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset Depois = Criado.AddHours(1);

    [Fact]
    public void Criar_ComecaDesligadoESemImagem()
    {
        // Act
        var mapa = MapaDaCampanha.Criar(Guid.NewGuid(), Criado);

        // Assert
        mapa.Ligado.ShouldBeFalse();
        mapa.ImagemPath.ShouldBeNull();
        mapa.TemImagem.ShouldBeFalse();
    }

    [Fact]
    public void Mudar_ImagemNova_DizQueAImagemMudou()
    {
        // Arrange
        var mapa = ComImagem("maps/a.webp");

        // Act
        var mudou = mapa.Mudar(ligado: true, "maps/b.webp", Depois);

        // Assert
        mudou.ShouldBeTrue();
        mapa.ImagemPath.ShouldBe("maps/b.webp");
        mapa.UpdatedAt.ShouldBe(Depois);
    }

    [Fact]
    public void Mudar_RemovendoAImagem_DizQueAImagemMudou()
    {
        // Arrange
        var mapa = ComImagem("maps/a.webp");

        // Act
        var mudou = mapa.Mudar(ligado: true, imagemPath: null, Depois);

        // Assert
        mudou.ShouldBeTrue();
        mapa.TemImagem.ShouldBeFalse();
    }

    [Fact]
    public void Mudar_SoDesligando_GuardaAImagemENaoDizQueMudou()
    {
        // Arrange
        var mapa = ComImagem("maps/a.webp");

        // Act
        var mudou = mapa.Mudar(ligado: false, "maps/a.webp", Depois);

        // Assert
        mudou.ShouldBeFalse();
        mapa.Ligado.ShouldBeFalse();
        mapa.ImagemPath.ShouldBe("maps/a.webp");
        mapa.UpdatedAt.ShouldBe(Depois);
    }

    [Fact]
    public void Mudar_NadaMudou_NaoMexeNoUpdatedAt()
    {
        // Arrange
        var mapa = ComImagem("maps/a.webp");

        // Act
        var mudou = mapa.Mudar(ligado: true, "maps/a.webp", Depois);

        // Assert
        mudou.ShouldBeFalse();
        mapa.UpdatedAt.ShouldBe(Criado);
    }

    private static MapaDaCampanha ComImagem(string path)
    {
        var mapa = MapaDaCampanha.Criar(Guid.NewGuid(), Criado);
        mapa.Mudar(ligado: true, path, Criado);
        return mapa;
    }
}
