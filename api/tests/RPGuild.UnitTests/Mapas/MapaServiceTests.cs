using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Time.Testing;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Mapas;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Mapas;

namespace RPGuild.UnitTests.Mapas;

public class MapaServiceTests
{
    private static readonly DateTimeOffset Agora = new(2026, 12, 8, 12, 0, 0, TimeSpan.Zero);
    private static readonly Guid MestreId = Guid.NewGuid();
    private static readonly Guid JogadorId = Guid.NewGuid();

    private readonly Campanha _campanha = Campanha.Criar(MestreId, 1, "A Mesa", null, null, null, Agora);
    private readonly ICampanhaRepository _campanhas = Substitute.For<ICampanhaRepository>();
    private readonly IMapaRepository _mapas = Substitute.For<IMapaRepository>();
    private readonly IStorageService _storage = Substitute.For<IStorageService>();
    private readonly ITransacao _transacao = Substitute.For<ITransacao>();
    private readonly MapaService _servico;

    public MapaServiceTests()
    {
        _campanhas.BuscarPorIdAsync(_campanha.Id, Arg.Any<CancellationToken>()).Returns(_campanha);
        _campanhas.EhJogadorAsync(_campanha.Id, JogadorId, Arg.Any<CancellationToken>()).Returns(true);
        _transacao.ExecutarAsync(Arg.Any<Func<Task>>(), Arg.Any<CancellationToken>())
            .Returns(chamada => chamada.Arg<Func<Task>>()());
        _mapas.AlfinetesAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>()).Returns([]);
        _storage.ObterUrlPublica(Arg.Any<string>()).Returns(chamada => $"https://storage/{chamada.Arg<string>()}");
        _servico = new MapaService(
            _mapas, new AcessoACampanha(_campanhas), _storage, _transacao, new FakeTimeProvider(Agora), NullLogger<MapaService>.Instance);
    }

    [Fact]
    public async Task MudarAsync_TrocandoAImagem_ApagaOsAlfinetesEAImagemAntiga()
    {
        // Arrange
        var antiga = NovaImagem();
        var nova = NovaImagem();
        DarMapa(antiga);

        // Act
        var resultado = await _servico.MudarAsync(MestreId, _campanha.Id, new MudarMapaRequest(true, nova), CancellationToken.None);

        // Assert
        resultado.Sucesso.ShouldBeTrue();
        resultado.Valor!.ImagemUrl.ShouldBe($"https://storage/{nova}");
        await _mapas.Received(1).RemoverAlfinetesAsync(_campanha.Id, Arg.Any<CancellationToken>());
        await _storage.Received(1).ApagarAsync(antiga, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task MudarAsync_MesmaImagemSoDesligando_GuardaOsAlfinetesEAImagem()
    {
        // Arrange
        var imagem = NovaImagem();
        DarMapa(imagem);

        // Act
        var resultado = await _servico.MudarAsync(MestreId, _campanha.Id, new MudarMapaRequest(false, imagem), CancellationToken.None);

        // Assert
        resultado.Valor!.Ligado.ShouldBeFalse();
        await _mapas.DidNotReceive().RemoverAlfinetesAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>());
        await _storage.DidNotReceive().ApagarAsync(Arg.Any<string>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task MudarAsync_PrimeiraImagem_NaoApagaNadaDoStorage()
    {
        // Arrange
        DarMapa(imagem: null);

        // Act
        var resultado = await _servico.MudarAsync(MestreId, _campanha.Id, new MudarMapaRequest(true, NovaImagem()), CancellationToken.None);

        // Assert
        resultado.Sucesso.ShouldBeTrue();
        await _storage.DidNotReceive().ApagarAsync(Arg.Any<string>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task MudarAsync_StorageFalhaAoApagar_AindaDaCerto()
    {
        // Arrange
        DarMapa(NovaImagem());
        _storage.ApagarAsync(Arg.Any<string>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException(new HttpRequestException("Storage fora do ar.")));

        // Act
        var resultado = await _servico.MudarAsync(MestreId, _campanha.Id, new MudarMapaRequest(true, NovaImagem()), CancellationToken.None);

        // Assert
        resultado.Sucesso.ShouldBeTrue();
    }

    [Fact]
    public async Task MudarAsync_ImagemDeOutroUsuario_RetornaErroSemMudar()
    {
        // Act
        var resultado = await _servico.MudarAsync(
            MestreId, _campanha.Id, new MudarMapaRequest(true, $"maps/{JogadorId}/{Guid.NewGuid()}.webp"), CancellationToken.None);

        // Assert
        resultado.Erro.ShouldBe(ErrosDoMapa.ImagemForaDaPasta);
        await _mapas.DidNotReceive().GarantirParaAlterarAsync(Arg.Any<Guid>(), Arg.Any<DateTimeOffset>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task MudarAsync_ImagemDeOutroTipoDeUpload_RetornaErro()
    {
        // Act
        var resultado = await _servico.MudarAsync(
            MestreId, _campanha.Id, new MudarMapaRequest(true, $"campaigns/{MestreId}/{Guid.NewGuid()}.webp"), CancellationToken.None);

        // Assert
        resultado.Erro.ShouldBe(ErrosDoMapa.ImagemForaDaPasta);
    }

    [Fact]
    public async Task MudarAsync_Jogador_RetornaSoOMestre()
    {
        // Act
        var resultado = await _servico.MudarAsync(JogadorId, _campanha.Id, new MudarMapaRequest(true, null), CancellationToken.None);

        // Assert
        resultado.Erro.ShouldBe(ErrosDeCampanha.SoOMestre);
    }

    [Fact]
    public async Task ColocarAsync_MapaDesligado_RetornaConflito()
    {
        // Arrange
        var fichaId = Guid.NewGuid();
        _mapas.BuscarParaAlterarAsync(_campanha.Id, Arg.Any<CancellationToken>()).Returns(Mapa(NovaImagem(), ligado: false));
        _mapas.FichaAsync(_campanha.Id, fichaId, Arg.Any<CancellationToken>()).Returns(new FichaNoMapa(fichaId, JogadorId, null));

        // Act
        var resultado = await _servico.ColocarAsync(JogadorId, _campanha.Id, fichaId, new ColocarAlfineteRequest(0.5, 0.5), CancellationToken.None);

        // Assert
        resultado.Erro.ShouldBe(ErrosDoMapa.MapaIndisponivel);
    }

    [Fact]
    public async Task ColocarAsync_JogadorNoNpc_RetornaSemPermissaoAntesDoConflito()
    {
        // Arrange
        var fichaId = Guid.NewGuid();
        _mapas.FichaAsync(_campanha.Id, fichaId, Arg.Any<CancellationToken>()).Returns(new FichaNoMapa(fichaId, MestreId, null));

        // Act
        var resultado = await _servico.ColocarAsync(JogadorId, _campanha.Id, fichaId, new ColocarAlfineteRequest(0.5, 0.5), CancellationToken.None);

        // Assert
        resultado.Erro.ShouldBe(ErrosDoMapa.SemPermissao);
        await _mapas.DidNotReceive().AdicionarAlfineteAsync(Arg.Any<AlfineteNoMapa>(), Arg.Any<CancellationToken>());
    }

    private static string NovaImagem() => $"maps/{MestreId}/{Guid.NewGuid()}.webp";

    private void DarMapa(string? imagem) =>
        _mapas.GarantirParaAlterarAsync(_campanha.Id, Arg.Any<DateTimeOffset>(), Arg.Any<CancellationToken>())
            .Returns(Mapa(imagem, ligado: true));

    private MapaDaCampanha Mapa(string? imagem, bool ligado)
    {
        var mapa = MapaDaCampanha.Criar(_campanha.Id, Agora);
        mapa.Mudar(ligado, imagem, Agora);
        return mapa;
    }
}
