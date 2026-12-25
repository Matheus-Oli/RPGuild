using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Moderacao;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Denunciar uma criação da oficina e, para o autor, ver e contestar a decisão.
/// </summary>
[ApiController]
[Authorize]
[Route("api/moderation")]
public sealed class ModeracaoController(DenunciaService denuncias) : ControllerBase
{
    /// <summary>
    /// Uma vez por pessoa em cada criação: de novo dá 409, como na própria criação.
    /// </summary>
    [HttpPost("/api/workshop/link/{code}/report")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Denunciar(string code, DenunciarRequest request, CancellationToken cancellationToken)
    {
        var resultado = await denuncias.DenunciarAsync(User.Id(), code, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Só o autor da criação.
    /// </summary>
    [HttpGet("{decisionId:guid}")]
    [ProducesResponseType<DecisaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Ver(Guid decisionId, CancellationToken cancellationToken)
    {
        var resultado = await denuncias.VerDecisaoAsync(User.Id(), decisionId, cancellationToken);
        return this.ParaResposta(resultado, d => Ok(d));
    }

    /// <summary>
    /// Só o autor, uma vez por decisão.
    /// </summary>
    [HttpPost("{decisionId:guid}/appeal")]
    [ProducesResponseType<DecisaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Contestar(Guid decisionId, ContestarRequest request, CancellationToken cancellationToken)
    {
        var resultado = await denuncias.ContestarAsync(User.Id(), decisionId, request, cancellationToken);
        return this.ParaResposta(resultado, d => Ok(d));
    }
}
