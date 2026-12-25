using Microsoft.Extensions.Time.Testing;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Sessoes;
using RPGuild.Domain.Contas;

namespace RPGuild.UnitTests.Contas;

public class GoogleAuthServiceTests
{
    private const string IdToken = "id-token-do-google";
    private const string TokenDeCadastro = "token-de-cadastro";

    private static readonly DateTimeOffset Agora = new(2026, 12, 8, 18, 0, 0, TimeSpan.Zero);

    private static readonly IdentidadeDoGoogle Conta = new("109876543210987654321", "muirenn@gmail.com", true, "Muirenn", Agora);

    private readonly IValidadorDoGoogle _google = Substitute.For<IValidadorDoGoogle>();
    private readonly ITokenDeCadastroDoGoogle _tokensDeCadastro = Substitute.For<ITokenDeCadastroDoGoogle>();
    private readonly IIdentityService _identity = Substitute.For<IIdentityService>();
    private readonly ITokenService _tokens = Substitute.For<ITokenService>();
    private readonly INotificador _notificador = Substitute.For<INotificador>();
    private readonly RefreshTokenRepositoryFalso _refreshTokens = new();
    private readonly GoogleAuthService _service;

    public GoogleAuthServiceTests()
    {
        _google.Habilitado.Returns(true);
        _google.ValidarAsync(IdToken, Arg.Any<CancellationToken>()).Returns(Conta);
        _tokens.GerarAccessToken(Arg.Any<UsuarioResponse>(), Arg.Any<Guid>()).Returns(new AccessToken("access", Agora.AddMinutes(15)));
        _tokensDeCadastro.Gerar(Arg.Any<CadastroDoGoogle>()).Returns(TokenDeCadastro);

        _service = new GoogleAuthService(
            _google,
            _tokensDeCadastro,
            _identity,
            _tokens,
            new RefreshTokenService(_refreshTokens, Substitute.For<IAssinaturaDePushRepository>(), new FakeTimeProvider(Agora)),
            new BloqueioNaEntrada(new AgendaOptions(), new FakeTimeProvider(Agora)),
            _notificador);
    }

    [Fact]
    public async Task EntrarAsync_ContaLigadaAoGoogle_AbreSessaoSemMexerNaConta()
    {
        // Arrange
        var perfil = Perfil(googleSubject: Conta.Subject);
        _identity.BuscarPorGoogleAsync(Conta.Subject, Arg.Any<CancellationToken>()).Returns(perfil);

        // Act
        var resultado = await EntrarAsync();

        // Assert
        resultado.Sucesso.ShouldBeTrue();
        resultado.Valor!.Sessao.ShouldNotBeNull();
        resultado.Valor.Cadastro.ShouldBeNull();
        _refreshTokens.Tokens.ShouldHaveSingleItem().UserId.ShouldBe(perfil.Id);
        await _identity.DidNotReceiveWithAnyArgs().VincularGoogleAsync(default, default!, default);
    }

    [Fact]
    public async Task EntrarAsync_ContaComOMesmoEmail_LigaOGoogleEAbreSessao()
    {
        // Arrange
        var perfil = Perfil();
        _identity.BuscarPorEmailAsync(Conta.Email, Arg.Any<CancellationToken>()).Returns(perfil);

        // Act
        var resultado = await EntrarAsync();

        // Assert
        resultado.Valor!.Sessao.ShouldNotBeNull();
        await _identity.Received(1).VincularGoogleAsync(perfil.Id, Conta.Subject, Arg.Any<CancellationToken>());
        _refreshTokens.Tokens.ShouldHaveSingleItem().UserId.ShouldBe(perfil.Id);
    }

    [Fact]
    public async Task EntrarAsync_EmailDeContaLigadaAOutroGoogle_RetornaConflitoSemLigar()
    {
        // Arrange
        _identity.BuscarPorEmailAsync(Conta.Email, Arg.Any<CancellationToken>()).Returns(Perfil(googleSubject: "outro-subject"));

        // Act
        var resultado = await EntrarAsync();

        // Assert
        resultado.Erro.ShouldBe(ErrosDeConta.GoogleDeOutraConta);
        await _identity.DidNotReceiveWithAnyArgs().VincularGoogleAsync(default, default!, default);
        _refreshTokens.Tokens.ShouldBeEmpty();
    }

    [Fact]
    public async Task EntrarAsync_SemConta_DevolveOTokenDeCadastroSemCriarConta()
    {
        // Act
        var resultado = await EntrarAsync();

        // Assert
        resultado.Valor!.Sessao.ShouldBeNull();
        resultado.Valor.Cadastro.ShouldBe(new CadastroPendenteDoGoogleResponse(true, TokenDeCadastro, Conta.Nome, Conta.Email));
        _tokensDeCadastro.Received(1).Gerar(new CadastroDoGoogle(Conta.Subject, Conta.Email, Conta.Nome));
        await _identity.DidNotReceiveWithAnyArgs().CriarUsuarioDoGoogleAsync(default!, default!, default!, default!, default);
        _refreshTokens.Tokens.ShouldBeEmpty();
    }

    [Fact]
    public async Task EntrarAsync_TokenInvalido_RetornaNaoAutorizado()
    {
        // Act
        var resultado = await _service.EntrarAsync(new EntrarComGoogleRequest("outro"), CancellationToken.None);

        // Assert
        resultado.Erro.ShouldBe(ErrosDeConta.TokenDoGoogleInvalido);
    }

    [Fact]
    public async Task EntrarAsync_EmailNaoVerificado_RetornaNaoAutorizadoSemProcurarConta()
    {
        // Arrange
        _google.ValidarAsync(IdToken, Arg.Any<CancellationToken>()).Returns(Conta with { EmailVerificado = false });

        // Act
        var resultado = await EntrarAsync();

        // Assert
        resultado.Erro.ShouldBe(ErrosDeConta.TokenDoGoogleInvalido);
        await _identity.DidNotReceiveWithAnyArgs().BuscarPorEmailAsync(default!, default);
    }

    [Fact]
    public async Task EntrarAsync_GoogleDesabilitado_RetornaIndisponivel()
    {
        // Arrange
        _google.Habilitado.Returns(false);

        // Act
        var resultado = await EntrarAsync();

        // Assert
        resultado.Erro.ShouldBe(ErrosDeConta.GoogleIndisponivel);
        resultado.Erro!.Tipo.ShouldBe(TipoErro.Indisponivel);
    }

    [Fact]
    public async Task CompletarCadastroAsync_TokenValido_CriaAContaDoGoogleEAbreSessao()
    {
        // Arrange
        _tokensDeCadastro.LerAsync(TokenDeCadastro).Returns(new CadastroDoGoogle(Conta.Subject, Conta.Email, Conta.Nome));
        var criado = new UsuarioResponse(Guid.NewGuid(), "Muirenn Editado", "Muirenn", Conta.Email);
        _identity.CriarUsuarioDoGoogleAsync("Muirenn Editado", Arg.Any<Nick>(), Conta.Email, Conta.Subject, Arg.Any<CancellationToken>())
            .Returns(criado);

        // Act
        var resultado = await _service.CompletarCadastroAsync(
            new CompletarCadastroDoGoogleRequest(TokenDeCadastro, "Muirenn", " Muirenn Editado "), CancellationToken.None);

        // Assert
        resultado.Sucesso.ShouldBeTrue();
        _refreshTokens.Tokens.ShouldHaveSingleItem().UserId.ShouldBe(criado.Id);
        await _notificador.Received(1).NotificarAsync(criado.Id, Arg.Any<BoasVindas>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task CompletarCadastroAsync_TokenVencidoOuInvalido_RetornaTempoEsgotado()
    {
        // Act
        var resultado = await _service.CompletarCadastroAsync(
            new CompletarCadastroDoGoogleRequest("vencido", "Muirenn", "Muirenn"), CancellationToken.None);

        // Assert
        resultado.Erro.ShouldBe(ErrosDeConta.TokenDeCadastroInvalido);
        await _identity.DidNotReceiveWithAnyArgs().CriarUsuarioDoGoogleAsync(default!, default!, default!, default!, default);
    }

    [Fact]
    public async Task CompletarCadastroAsync_NickEmUso_RetornaOErroSemAbrirSessao()
    {
        // Arrange
        _tokensDeCadastro.LerAsync(TokenDeCadastro).Returns(new CadastroDoGoogle(Conta.Subject, Conta.Email, Conta.Nome));
        _identity.CriarUsuarioDoGoogleAsync(default!, default!, default!, default!, default).ReturnsForAnyArgs(ErrosDeConta.NickEmUso);

        // Act
        var resultado = await _service.CompletarCadastroAsync(
            new CompletarCadastroDoGoogleRequest(TokenDeCadastro, "Muirenn", "Muirenn"), CancellationToken.None);

        // Assert
        resultado.Erro.ShouldBe(ErrosDeConta.NickEmUso);
        _refreshTokens.Tokens.ShouldBeEmpty();
    }

    private Task<Resultado<EntradaComGoogle>> EntrarAsync() =>
        _service.EntrarAsync(new EntrarComGoogleRequest(IdToken), CancellationToken.None);

    private static DadosDoPerfil Perfil(string? googleSubject = null) =>
        new(Guid.NewGuid(), "Muirenn", "muirenn", Conta.Email, null, GoogleSubject: googleSubject);
}
