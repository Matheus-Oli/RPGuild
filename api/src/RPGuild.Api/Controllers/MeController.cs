using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using RPGuild.Api.Http;
using RPGuild.Application.Contas;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/me")]
public sealed class MeController(IPerfilService perfil, ExclusaoDeContaService exclusao) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<PerfilResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        var resultado = await perfil.ObterAsync(User.Id(), cancellationToken);
        return this.ParaResposta(resultado, Ok);
    }

    [HttpPut]
    [ProducesResponseType<PerfilResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Put(AtualizarPerfilRequest request, CancellationToken cancellationToken)
    {
        var resultado = await perfil.AtualizarAsync(User.Id(), request, cancellationToken);
        return this.ParaResposta(resultado, Ok);
    }

    [HttpPut("preferences")]
    [ProducesResponseType<PreferenciasResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> PutPreferences(AtualizarPreferenciasRequest request, CancellationToken cancellationToken)
    {
        var resultado = await perfil.AtualizarPreferenciasAsync(User.Id(), request, cancellationToken);
        return this.ParaResposta(resultado, Ok);
    }

    [HttpPut("email")]
    [EnableRateLimiting(LimiteDeRequisicoes.Email)]
    [ProducesResponseType(StatusCodes.Status202Accepted)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> PutEmail(TrocarEmailRequest request, CancellationToken cancellationToken)
    {
        var resultado = await perfil.PedirTrocaDeEmailAsync(User.Id(), request, cancellationToken);
        return this.ParaResposta(resultado, _ => Accepted());
    }

    [HttpPut("password")]
    [EnableRateLimiting(LimiteDeRequisicoes.Senha)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> PutPassword(TrocarSenhaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await perfil.TrocarSenhaAsync(User.Id(), request, User.SessaoId(), cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    // Só para a conta sem senha (entrou pelo Google): não pede a senha atual. Com senha, 409.
    [HttpPost("password/set")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> SetPassword(DefinirSenhaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await perfil.DefinirSenhaAsync(User.Id(), request, User.SessaoId(), cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpDelete]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status423Locked)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Delete(ExcluirContaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await exclusao.ExcluirAsync(User.Id(), request, cancellationToken);
        return this.ParaResposta(resultado, _ =>
        {
            // A conta não existe mais: a sessão deste navegador acaba junto (os refresh tokens já foram no cascade).
            RefreshCookie.Apagar(Response);
            return NoContent();
        });
    }

    // Anônimo: o link chega por e-mail e pode ser aberto sem estar logado. Se vier Bearer, a sessão dele continua.
    [AllowAnonymous]
    [HttpPost("email/confirm")]
    [EnableRateLimiting(LimiteDeRequisicoes.Senha)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ConfirmEmail(ConfirmarTrocaDeEmailRequest request, CancellationToken cancellationToken)
    {
        var resultado = await perfil.ConfirmarTrocaDeEmailAsync(request, User.SessaoId(), cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
