using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using RPGuild.Api.Http;
using RPGuild.Application.Campanhas;
using RPGuild.Application.SaidaDePlayer;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Saída de player: o pedido do jogador e a remoção feita pelo mestre.
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}")]
public sealed class LeaveRequestsController(SaidaDePlayerService saidas) : ControllerBase
{
    /// <summary>
    /// O jogador pede para sair. O corpo é opcional (sem ele, ou sem mensagem, a mensagem fica null).
    /// </summary>
    [HttpPost("leave-requests")]
    [ProducesResponseType<PedidoDeSaidaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Pedir(
        Guid campaignId,
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] PedirSaidaRequest? request,
        CancellationToken cancellationToken)
    {
        var resultado = await saidas.PedirAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, pedido => StatusCode(StatusCodes.Status201Created, pedido));
    }

    /// <summary>
    /// Os pedidos pendentes, do mais antigo para o mais novo. Só o mestre.
    /// </summary>
    [HttpGet("leave-requests")]
    [ProducesResponseType<IReadOnlyList<PedidoDeSaidaNaListaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Pendentes(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await saidas.ListarPendentesAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, pendentes => Ok(pendentes));
    }

    /// <summary>
    /// O jogador cancela o próprio pedido pendente.
    /// </summary>
    [HttpDelete("leave-requests/{requestId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Cancelar(Guid campaignId, Guid requestId, CancellationToken cancellationToken)
    {
        var resultado = await saidas.CancelarAsync(User.Id(), campaignId, requestId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// O mestre recusa um pedido pendente, com motivo opcional. O corpo é opcional.
    /// </summary>
    [HttpPost("leave-requests/{requestId:guid}/decline")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Recusar(
        Guid campaignId,
        Guid requestId,
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] RecusarPedidoDeSaidaRequest? request,
        CancellationToken cancellationToken)
    {
        var resultado = await saidas.RecusarAsync(User.Id(), campaignId, requestId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// O que a remoção vai mexer, sem gravar nada. Só o mestre.
    /// </summary>
    [HttpGet("members/{userId:guid}/removal-preview")]
    [ProducesResponseType<PreviaDaRemocaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Previa(Guid campaignId, Guid userId, CancellationToken cancellationToken)
    {
        var resultado = await saidas.PreviaAsync(User.Id(), campaignId, userId, cancellationToken);
        return this.ParaResposta(resultado, previa => Ok(previa));
    }

    /// <summary>
    /// O mestre remove o jogador, com ou sem pedido, decidindo cada ficha. Uma transação só.
    /// </summary>
    [HttpPost("members/{userId:guid}/removal")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Remover(
        Guid campaignId, Guid userId, RemoverJogadorRequest request, CancellationToken cancellationToken)
    {
        var resultado = await saidas.RemoverAsync(User.Id(), campaignId, userId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
