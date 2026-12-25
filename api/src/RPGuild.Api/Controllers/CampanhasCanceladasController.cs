using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Campanhas;

namespace RPGuild.Api.Controllers;

/// <summary>
/// As campanhas canceladas porque o mestre foi banido, para os jogadores levarem o que era deles antes do prazo.
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/canceled")]
public sealed class CampanhasCanceladasController(CampanhasCanceladas canceladas) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<CampanhaCanceladaResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken) =>
        Ok(await canceladas.ListarAsync(User.Id(), cancellationToken));

    /// <summary>
    /// As fichas da pessoa, os documentos e as criações que ela via.
    /// </summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType<DespedidaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Ver(Guid id, CancellationToken cancellationToken) =>
        this.ParaResposta(await canceladas.VerAsync(User.Id(), id, cancellationToken), d => Ok(d));

    /// <summary>
    /// Copia as criações para as salvas da pessoa na oficina.
    /// </summary>
    [HttpPost("{id:guid}/save")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Levar(Guid id, LevarParaAOficinaRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await canceladas.LevarParaAOficinaAsync(User.Id(), id, request, cancellationToken), _ => NoContent());
}
