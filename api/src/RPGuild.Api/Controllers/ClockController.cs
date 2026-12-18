using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Clocks;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Os Clocks compartilhados do Fabula Ultima. Campanha de outro sistema: 409 clocks_only_fu.
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/clocks")]
public sealed class ClockController(ClockService clocks) : ControllerBase
{
    /// <summary>
    /// Os Clocks na ordem da lista. O mestre vê todos; o jogador, só os visíveis.
    /// </summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ClockResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Listar(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await clocks.ListarAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// Só o mestre. Entra no fim da lista, com 0 seções preenchidas.
    /// </summary>
    [HttpPost]
    [ProducesResponseType<ClockResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar(Guid campaignId, SalvarClockRequest request, CancellationToken cancellationToken)
    {
        var resultado = await clocks.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, clock => StatusCode(StatusCodes.Status201Created, clock));
    }

    /// <summary>
    /// Só o mestre. Nome, tipo, seções e visibilidade; com menos seções, as preenchidas param no novo total.
    /// </summary>
    [HttpPut("{clockId:guid}")]
    [ProducesResponseType<ClockResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Editar(
        Guid campaignId, Guid clockId, SalvarClockRequest request, CancellationToken cancellationToken)
    {
        var resultado = await clocks.EditarAsync(User.Id(), campaignId, clockId, request, cancellationToken);
        return this.ParaResposta(resultado, clock => Ok(clock));
    }

    /// <summary>
    /// Só o mestre. Preenche (delta positivo) ou apaga (negativo) seções, parando em 0 e no total.
    /// </summary>
    [HttpPost("{clockId:guid}/advance")]
    [ProducesResponseType<ClockResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Avancar(
        Guid campaignId, Guid clockId, AvancarClockRequest request, CancellationToken cancellationToken)
    {
        var resultado = await clocks.AvancarAsync(User.Id(), campaignId, clockId, request, cancellationToken);
        return this.ParaResposta(resultado, clock => Ok(clock));
    }

    /// <summary>
    /// Só o mestre. Todos os Clocks da campanha na ordem nova.
    /// </summary>
    [HttpPut("order")]
    [ProducesResponseType<IReadOnlyList<ClockResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Ordenar(Guid campaignId, OrdenarClocksRequest request, CancellationToken cancellationToken)
    {
        var resultado = await clocks.OrdenarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    [HttpDelete("{clockId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Apagar(Guid campaignId, Guid clockId, CancellationToken cancellationToken)
    {
        var resultado = await clocks.ApagarAsync(User.Id(), campaignId, clockId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
