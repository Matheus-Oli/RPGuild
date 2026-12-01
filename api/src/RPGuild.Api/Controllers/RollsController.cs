using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Rolagens;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public sealed class RollsController(RolagemService rolagens) : ControllerBase
{
    [HttpPost("campaigns/{campaignId:guid}/rolls")]
    [ProducesResponseType<RolagemResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Rolar(Guid campaignId, RolarRequest request, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.RolarAsync(User.Id(), campaignId, request, cancellationToken);

        // Sem GET de uma rolagem só, então sem Location.
        return this.ParaResposta(resultado, rolagem => StatusCode(StatusCodes.Status201Created, rolagem));
    }

    [HttpGet("characters/{characterId:guid}/rolls")]
    [ProducesResponseType<PaginaDeRolagensResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> HistoricoDaFicha(
        Guid characterId, [FromQuery] HistoricoDaFichaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.HistoricoDaFichaAsync(User.Id(), characterId, request, cancellationToken);
        return this.ParaResposta(resultado, pagina => Ok(pagina));
    }

    [HttpGet("campaigns/{campaignId:guid}/rolls/feed")]
    [ProducesResponseType<RolagemResponse[]>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Feed(Guid campaignId, [FromQuery] FeedDeRolagensRequest request, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.FeedAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, feed => Ok(feed));
    }

    [HttpGet("campaigns/{campaignId:guid}/rolls")]
    [ProducesResponseType<PaginaDeRolagensResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Painel(Guid campaignId, [FromQuery] PainelDeRolagensRequest request, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.PainelAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, pagina => Ok(pagina));
    }
}
