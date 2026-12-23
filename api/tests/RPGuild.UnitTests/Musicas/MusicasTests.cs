using RPGuild.Application.Musicas;
using RPGuild.Domain.Musicas;

namespace RPGuild.UnitTests.Musicas;

public class TocadorDaCampanhaTests
{
    private static readonly DateTimeOffset Agora = new(2026, 12, 22, 20, 0, 0, TimeSpan.Zero);

    [Fact]
    public void PosicaoEm_Tocando_AndaComORelogio()
    {
        // Arrange
        var tocador = TocadorDaCampanha.Criar(Guid.NewGuid(), Agora);
        tocador.Mudar(Guid.NewGuid(), tocando: true, 10_000, TocadorDaCampanha.RepetirTodas, Agora);

        // Act
        var posicao = tocador.PosicaoEm(Agora.AddSeconds(5), duracaoMs: 60_000);

        // Assert
        posicao.ShouldBe(15_000);
    }

    [Fact]
    public void PosicaoEm_SeguindoALista_ParaNoFim()
    {
        // Arrange
        var tocador = TocadorDaCampanha.Criar(Guid.NewGuid(), Agora);
        tocador.Mudar(Guid.NewGuid(), tocando: true, 0, TocadorDaCampanha.RepetirTodas, Agora);

        // Act / Assert
        tocador.PosicaoEm(Agora.AddMinutes(5), duracaoMs: 60_000).ShouldBe(60_000);
    }

    [Fact]
    public void PosicaoEm_RepetindoUma_DaAVolta()
    {
        // Arrange
        var tocador = TocadorDaCampanha.Criar(Guid.NewGuid(), Agora);
        tocador.Mudar(Guid.NewGuid(), tocando: true, 0, TocadorDaCampanha.RepetirUma, Agora);

        // Act / Assert
        tocador.PosicaoEm(Agora.AddSeconds(65), duracaoMs: 60_000).ShouldBe(5_000);
    }

    [Fact]
    public void PosicaoEm_Pausado_FicaParado()
    {
        // Arrange
        var tocador = TocadorDaCampanha.Criar(Guid.NewGuid(), Agora);
        tocador.Mudar(Guid.NewGuid(), tocando: false, 12_000, TocadorDaCampanha.RepetirTodas, Agora);

        // Act / Assert
        tocador.PosicaoEm(Agora.AddHours(2), duracaoMs: 60_000).ShouldBe(12_000);
    }

    [Fact]
    public void Mudar_SemMusica_NaoTocaESobeAVersao()
    {
        // Arrange
        var tocador = TocadorDaCampanha.Criar(Guid.NewGuid(), Agora);

        // Act
        tocador.Mudar(null, tocando: true, 5_000, TocadorDaCampanha.RepetirTodas, Agora);

        // Assert
        tocador.Tocando.ShouldBeFalse();
        tocador.PosicaoMs.ShouldBe(0);
        tocador.Versao.ShouldBe(1);
    }

    private static MusicaDaCampanha Arquivo() => MusicaDaCampanha.Criar(Guid.NewGuid(), "Arquivo", "a.mp3", 1, 60_000, Agora);

    private static MusicaDaCampanha Video() => MusicaDaCampanha.DoYoutube(Guid.NewGuid(), "Vídeo", "dQw4w9WgXcQ", 60_000, Agora);

    [Theory]
    [InlineData("cross", false, false, 0)]
    [InlineData("cross", true, false, 2000)]
    [InlineData("cross", false, true, 2000)]
    [InlineData("fade", false, false, 2000)]
    [InlineData("cut", false, false, 0)]
    public void Trocar_ANovaEsperaAAnteriorSumirQuandoNaoCruza(string transicao, bool deVideo, bool paraVideo, int esperaMs)
    {
        // Arrange
        var de = deVideo ? Video() : Arquivo();
        var tocador = TocadorDaCampanha.Criar(Guid.NewGuid(), Agora);
        tocador.MudarTransicao(transicao, 4000);
        tocador.Mudar(de.Id, tocando: true, 0, TocadorDaCampanha.RepetirTodas, Agora);

        // Act
        tocador.Trocar(de, paraVideo ? Video() : Arquivo(), 0, TocadorDaCampanha.RepetirTodas, Agora.AddSeconds(10));

        // Assert
        tocador.IniciadaEm.ShouldBe(Agora.AddSeconds(10).AddMilliseconds(esperaMs));
        tocador.PosicaoEm(Agora.AddSeconds(10), 60_000).ShouldBe(0);
    }

    [Fact]
    public void Trocar_NoFimDaMusica_NaoDeixaSilencio()
    {
        // Arrange
        var de = Arquivo();
        var tocador = TocadorDaCampanha.Criar(Guid.NewGuid(), Agora);
        tocador.MudarTransicao(TocadorDaCampanha.TransicaoSumir, 4000);
        tocador.Mudar(de.Id, tocando: true, 0, TocadorDaCampanha.RepetirTodas, Agora);

        // Act
        tocador.Trocar(de, Arquivo(), 0, TocadorDaCampanha.RepetirTodas, Agora.AddSeconds(60));

        // Assert
        tocador.IniciadaEm.ShouldBe(Agora.AddSeconds(60));
    }
}

public class FormatosDeMusicaTests
{
    [Theory]
    [InlineData(new byte[] { 0x49, 0x44, 0x33, 4, 0 }, "mp3")]
    [InlineData(new byte[] { 0xFF, 0xFB, 0x90, 0x64 }, "mp3")]
    [InlineData(new byte[] { 0x4F, 0x67, 0x67, 0x53, 0 }, "ogg")]
    [InlineData(new byte[] { 0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45 }, "wav")]
    [InlineData(new byte[] { 0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4D, 0x34, 0x41, 0x20 }, "m4a")]
    public void Reconhecer_FormatosAceitos(byte[] comeco, string extensao) =>
        FormatosDeMusica.Reconhecer(comeco).ShouldBe(extensao);

    [Theory]
    [InlineData(new byte[] { 0x89, 0x50, 0x4E, 0x47 })]
    [InlineData(new byte[] { 0x3C, 0x68, 0x74, 0x6D, 0x6C })]
    [InlineData(new byte[] { 0xFF, 0xD8, 0xFF, 0xE0 })]
    [InlineData(new byte[0])]
    public void Reconhecer_OutrosArquivos_Null(byte[] comeco) => FormatosDeMusica.Reconhecer(comeco).ShouldBeNull();

    [Fact]
    public void TipoDoArquivo_NomeGerado_DevolveOTipo() =>
        FormatosDeMusica.TipoDoArquivo(FormatosDeMusica.NovoArquivo("ogg")).ShouldBe("audio/ogg");

    [Theory]
    [InlineData("../segredo.mp3")]
    [InlineData("abc.mp3")]
    [InlineData("0123456789abcdef0123456789abcdef.exe")]
    [InlineData("0123456789abcdef0123456789abcdef.mp3.parcial")]
    [InlineData("0123456789abcdef0123456789abcdef")]
    public void TipoDoArquivo_NomeQueNaoFoiGerado_Null(string nome) => FormatosDeMusica.TipoDoArquivo(nome).ShouldBeNull();
}
