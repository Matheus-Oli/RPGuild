using RPGuild.Application.Contas;
using RPGuild.Application.Taberna;
using RPGuild.Application.Oficina;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Taberna;

namespace RPGuild.UnitTests.Taberna;

public class PerfilDeUsuarioServiceTests
{
    private static readonly DateTimeOffset Agora = new(2026, 12, 8, 18, 0, 0, TimeSpan.Zero);

    private static readonly DadosDoPerfil Eu = new(Guid.NewGuid(), "Muirenn", "muirenn", "muirenn@rpguild.app", null);
    private static readonly DadosDoPerfil Outro =
        new(Guid.NewGuid(), "Thorin", "Thorin", "thorin@rpguild.app", "avatars/t.png", CriadoEm: Agora.AddMonths(-2));

    private readonly AmizadeRepositoryFalso _amizades = new();
    private readonly IIdentityService _identity = Substitute.For<IIdentityService>();
    private readonly ICampanhasEmComum _campanhasEmComum = Substitute.For<ICampanhasEmComum>();
    private readonly IStorageService _storage = Substitute.For<IStorageService>();
    private readonly PerfilDeUsuarioService _service;

    public PerfilDeUsuarioServiceTests()
    {
        _identity.BuscarPorNickAsync("thorin", Arg.Any<CancellationToken>()).Returns(Outro);
        _identity.BuscarPorNickAsync("muirenn", Arg.Any<CancellationToken>()).Returns(Eu);
        _storage.ObterUrlPublica("avatars/t.png").Returns("https://cdn/t.png");
        _campanhasEmComum.ListarAsync(Eu.Id, Outro.Id, Arg.Any<CancellationToken>())
            .Returns([new CampanhaEmComumResponse(Guid.NewGuid(), "A Mina Perdida")]);
        _service = new PerfilDeUsuarioService(_identity, _amizades, _campanhasEmComum, _storage, Substitute.For<IOficinaRepository>());
    }

    [Fact]
    public async Task ObterAsync_OutroUsuario_TrazOsDadosPublicosEAsCampanhasEmComum()
    {
        // Act
        var perfil = (await _service.ObterAsync(Eu.Id, "THORIN", CancellationToken.None)).Valor!;

        // Assert
        perfil.UserId.ShouldBe(Outro.Id);
        perfil.Nick.ShouldBe("Thorin");
        perfil.AvatarUrl.ShouldBe("https://cdn/t.png");
        perfil.NoRpguildDesde.ShouldBe(Agora.AddMonths(-2));
        perfil.CampanhasEmComum.ShouldHaveSingleItem().Nome.ShouldBe("A Mina Perdida");
        perfil.Amizade.ShouldBe(new AmizadeComUsuarioResponse(SituacaoDaAmizade.Nenhuma, null, null));
    }

    [Fact]
    public async Task ObterAsync_PedidoQueEuEnviei_RequestSentComOId()
    {
        // Arrange
        var pedido = Amizade.Pedir(Eu.Id, Outro.Id, Agora);
        _amizades.Amizades.Add(pedido);

        // Act
        var perfil = (await _service.ObterAsync(Eu.Id, "thorin", CancellationToken.None)).Valor!;

        // Assert
        perfil.Amizade.ShouldBe(new AmizadeComUsuarioResponse(SituacaoDaAmizade.PedidoEnviado, pedido.Id, null));
    }

    [Fact]
    public async Task ObterAsync_PedidoQueRecebi_RequestReceivedComOId()
    {
        // Arrange
        var pedido = Amizade.Pedir(Outro.Id, Eu.Id, Agora);
        _amizades.Amizades.Add(pedido);

        // Act
        var perfil = (await _service.ObterAsync(Eu.Id, "thorin", CancellationToken.None)).Valor!;

        // Assert
        perfil.Amizade.ShouldBe(new AmizadeComUsuarioResponse(SituacaoDaAmizade.PedidoRecebido, pedido.Id, null));
    }

    [Fact]
    public async Task ObterAsync_Amigos_FriendsComAmigosDesde()
    {
        // Arrange
        var amizade = Amizade.Pedir(Outro.Id, Eu.Id, Agora.AddDays(-3));
        amizade.Aceitar(Agora.AddDays(-2));
        _amizades.Amizades.Add(amizade);

        // Act
        var perfil = (await _service.ObterAsync(Eu.Id, "thorin", CancellationToken.None)).Valor!;

        // Assert
        perfil.Amizade.ShouldBe(new AmizadeComUsuarioResponse(SituacaoDaAmizade.Amigos, null, Agora.AddDays(-2)));
    }

    [Fact]
    public async Task ObterAsync_PedidoRecusado_ContaComoNenhuma()
    {
        // Arrange
        var amizade = Amizade.Pedir(Eu.Id, Outro.Id, Agora.AddDays(-3));
        amizade.Recusar(Agora.AddDays(-2));
        _amizades.Amizades.Add(amizade);

        // Act
        var perfil = (await _service.ObterAsync(Eu.Id, "thorin", CancellationToken.None)).Valor!;

        // Assert
        perfil.Amizade.Status.ShouldBe(SituacaoDaAmizade.Nenhuma);
    }

    [Fact]
    public async Task ObterAsync_ProprioPerfil_SelfSemCampanhasEmComum()
    {
        // Act
        var perfil = (await _service.ObterAsync(Eu.Id, "muirenn", CancellationToken.None)).Valor!;

        // Assert
        perfil.Amizade.Status.ShouldBe(SituacaoDaAmizade.Eu);
        perfil.CampanhasEmComum.ShouldBeEmpty();
    }

    [Theory]
    [InlineData("ninguem")]
    [InlineData("a!")]
    public async Task ObterAsync_NickSemDono_RetornaNaoEncontrado(string nick)
    {
        // Act
        var resultado = await _service.ObterAsync(Eu.Id, nick, CancellationToken.None);

        // Assert
        resultado.Erro.ShouldBe(ErrosDaTaberna.PerfilNaoEncontrado);
    }
}
