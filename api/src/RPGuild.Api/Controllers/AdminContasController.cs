using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Moderacao;
using RPGuild.Application.VisaoGeral;

namespace RPGuild.Api.Controllers;

/// <summary>
/// As abas Visão geral e Contas da Administração. Conta comum: 403 em tudo.
/// </summary>
[ApiController]
[Authorize(Policy = SoAdministrador.Politica)]
[Route("api/admin")]
public sealed class AdminContasController(ContasService contas, VisaoGeralService visaoGeral) : ControllerBase
{
    [HttpGet("overview")]
    [ProducesResponseType<VisaoGeralResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> VerVisaoGeral(CancellationToken cancellationToken) => Ok(await visaoGeral.VerAsync(cancellationToken));

    /// <summary>
    /// As contas, da mais nova à mais antiga, em páginas de 30.
    /// </summary>
    /// <param name="search">Parte do nome, do nick ou do e-mail.</param>
    /// <param name="blocked">true: só as suspensas e as banidas.</param>
    [HttpGet("accounts")]
    [ProducesResponseType<PaginaDeContasResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken, string? search = null, bool blocked = false, int page = 1) =>
        Ok(await contas.ListarAsync(search, blocked, page, cancellationToken));

    /// <summary>
    /// Suspende por alguns dias ou, sem prazo, bane. A pessoa sai do site na hora.
    /// </summary>
    [HttpPost("accounts/{userId:guid}/block")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Bloquear(Guid userId, BloquearContaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await contas.BloquearAsync(User.Id(), userId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Desfaz a suspensão ou o banimento.
    /// </summary>
    [HttpDelete("accounts/{userId:guid}/block")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Desfazer(Guid userId, CancellationToken cancellationToken)
    {
        var resultado = await contas.DesfazerAsync(User.Id(), userId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
