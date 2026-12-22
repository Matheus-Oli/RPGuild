using RPGuild.Domain.Documentos;

namespace RPGuild.UnitTests.Documentos;

public class QuemVeODocumentoTests
{
    private static readonly DateTimeOffset Agora = new(2026, 12, 22, 12, 0, 0, TimeSpan.Zero);
    private static readonly Guid Dono = Guid.NewGuid();
    private static readonly Guid Ana = Guid.NewGuid();
    private static readonly Guid Bia = Guid.NewGuid();

    private static Documento Novo() => Documento.Criar(Guid.NewGuid(), Dono, null, "Segredo", 0, Agora);

    [Fact]
    public void Compartilhar_DevolveSoQuemEntrouAgora()
    {
        // Arrange
        var documento = Novo();
        documento.Compartilhar([Ana]).ShouldBe([Ana]);

        // Act
        var entraram = documento.Compartilhar([Ana, Bia, Bia, Dono]);

        // Assert
        entraram.ShouldBe([Bia]);
        documento.VisivelPara.ShouldBe([Ana, Bia]);
    }

    [Fact]
    public void Compartilhar_DocumentoPublico_AListaFicaVazia()
    {
        // Arrange
        var documento = Novo();
        documento.Compartilhar([Ana]);
        documento.Salvar("Segredo", Documento.ConteudoVazio, false, VisibilidadeDoDocumento.Publica, Agora);

        // Act
        var entraram = documento.Compartilhar([Ana, Bia]);

        // Assert
        entraram.ShouldBeEmpty();
        documento.VisivelPara.ShouldBeEmpty();
    }

    [Fact]
    public void PassarParaOMestre_NinguemMaisVe()
    {
        // Arrange
        var documento = Novo();
        documento.Compartilhar([Ana]);

        // Act
        documento.PassarParaOMestre(Guid.NewGuid(), Guid.NewGuid(), 0);

        // Assert
        documento.VisivelPara.ShouldBeEmpty();
    }
}
