using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using RPGuild.Api.Http;
using RPGuild.Application.Contas;

namespace RPGuild.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(IAuthService auth, GoogleAuthService google) : ControllerBase
{
    [HttpPost("register")]
    [EnableRateLimiting(LimiteDeRequisicoes.Email)]
    [ProducesResponseType<UsuarioResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(RegistrarRequest request, CancellationToken cancellationToken)
    {
        var resultado = await auth.RegistrarAsync(request, cancellationToken);
        return this.ParaResposta(resultado, usuario => StatusCode(StatusCodes.Status201Created, usuario));
    }

    [HttpPost("login")]
    [EnableRateLimiting(LimiteDeRequisicoes.Senha)]
    [ProducesResponseType<AccessTokenResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Login(LoginRequest request, CancellationToken cancellationToken)
    {
        var resultado = await auth.LoginAsync(request, cancellationToken);
        return this.ParaResposta(resultado, Sessao);
    }

    // Conta ligada ao Google (ou com o mesmo e-mail): entra. Sem conta: 200 com needsNick e o token de cadastro.
    [HttpPost("google")]
    [EnableRateLimiting(LimiteDeRequisicoes.Senha)]
    [ProducesResponseType<AccessTokenResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<CadastroPendenteDoGoogleResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Google(EntrarComGoogleRequest request, CancellationToken cancellationToken)
    {
        var resultado = await google.EntrarAsync(request, cancellationToken);
        return this.ParaResposta(resultado, entrada => entrada.Sessao is { } sessao ? Sessao(sessao) : Ok(entrada.Cadastro));
    }

    [HttpPost("google/complete")]
    [EnableRateLimiting(LimiteDeRequisicoes.Email)]
    [ProducesResponseType<AccessTokenResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> GoogleComplete(CompletarCadastroDoGoogleRequest request, CancellationToken cancellationToken)
    {
        var resultado = await google.CompletarCadastroAsync(request, cancellationToken);
        return this.ParaResposta(resultado, Sessao);
    }

    [HttpPost("refresh")]
    [ProducesResponseType<AccessTokenResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Refresh(CancellationToken cancellationToken)
    {
        var resultado = await auth.RenovarAsync(RefreshCookie.Ler(Request), cancellationToken);
        return this.ParaResposta(resultado, Sessao);
    }

    // Anônimo, para o cadastro consultar enquanto a pessoa digita. Nick fora da regra dá 400 pela validação.
    [HttpGet("nick-available")]
    [ProducesResponseType<NickDisponivelResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> NickAvailable([FromQuery] NickDisponivelRequest request, CancellationToken cancellationToken) =>
        Ok(await auth.NickDisponivelAsync(request, cancellationToken));

    // Sempre 204, com ou sem conta para o e-mail: a resposta não revela quais e-mails estão cadastrados.
    [HttpPost("forgot-password")]
    [EnableRateLimiting(LimiteDeRequisicoes.Email)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ForgotPassword(EsqueciSenhaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await auth.EsqueciSenhaAsync(request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPost("reset-password")]
    [EnableRateLimiting(LimiteDeRequisicoes.Senha)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResetPassword(RedefinirSenhaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await auth.RedefinirSenhaAsync(request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        await auth.LogoutAsync(RefreshCookie.Ler(Request), cancellationToken);
        RefreshCookie.Apagar(Response);
        return NoContent();
    }

    private OkObjectResult Sessao(SessaoAutenticada sessao)
    {
        RefreshCookie.Definir(Response, sessao.Refresh);
        return Ok(new AccessTokenResponse(sessao.Access.Token, sessao.Access.ExpiresAt));
    }
}
