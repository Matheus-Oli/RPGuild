using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using RPGuild.Api.Http;
using RPGuild.Application.Taberna;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/friends")]
public sealed class FriendsController(AmizadeService amizades) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<AmigoResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Amigos(CancellationToken cancellationToken) =>
        Ok(await amizades.ListarAmigosAsync(User.Id(), cancellationToken));

    [HttpGet("requests")]
    [ProducesResponseType<PedidosResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Pedidos(CancellationToken cancellationToken) =>
        Ok(await amizades.ListarPedidosAsync(User.Id(), cancellationToken));

    [HttpPost("requests")]
    [EnableRateLimiting(LimiteDeRequisicoes.Email)]
    [ProducesResponseType<PedidoEnviadoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Enviar(EnviarPedidoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await amizades.EnviarAsync(User.Id(), request, cancellationToken);
        return this.ParaResposta(resultado, pedido => StatusCode(StatusCodes.Status201Created, pedido));
    }

    [HttpPost("requests/{id:guid}/accept")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Aceitar(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await amizades.AceitarAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPost("requests/{id:guid}/decline")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Recusar(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await amizades.RecusarAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpDelete("requests/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Cancelar(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await amizades.CancelarAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// O apelido do amigo, que só quem deu vê. Vazio tira.
    /// </summary>
    [HttpPut("{userId:guid}/alias")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DarApelido(Guid userId, DarApelidoRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await amizades.DarApelidoAsync(User.Id(), userId, request, cancellationToken), _ => NoContent());

    [HttpDelete("{userId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Remover(Guid userId, CancellationToken cancellationToken)
    {
        var resultado = await amizades.RemoverAmigoAsync(User.Id(), userId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
