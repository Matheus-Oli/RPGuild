using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Mapas;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/map")]
public sealed class MapController(MapaService mapas) : ControllerBase
{
    /// <summary>
    /// O mapa e todos os alfinetes, para qualquer membro. Sem mapa criado ainda: enabled false, imageUrl null, pins [].
    /// </summary>
    [HttpGet]
    [ProducesResponseType<MapaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Ver(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.VerAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, mapa => Ok(mapa));
    }

    /// <summary>
    /// Só o mestre. Trocar a imagem apaga todos os alfinetes e a imagem antiga.
    /// </summary>
    [HttpPut]
    [ProducesResponseType<MapaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Mudar(Guid campaignId, MudarMapaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await mapas.MudarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, mapa => Ok(mapa));
    }

    /// <summary>
    /// Coloca ou move o alfinete da ficha (x e y de 0 a 1). 409 se o mapa está desligado ou sem imagem.
    /// </summary>
    [HttpPut("pins/{characterId:guid}")]
    [ProducesResponseType<AlfineteResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Colocar(
        Guid campaignId, Guid characterId, ColocarAlfineteRequest request, CancellationToken cancellationToken)
    {
        var resultado = await mapas.ColocarAsync(User.Id(), campaignId, characterId, request, cancellationToken);
        return this.ParaResposta(resultado, alfinete => Ok(alfinete));
    }

    [HttpDelete("pins/{characterId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Remover(Guid campaignId, Guid characterId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.RemoverAsync(User.Id(), campaignId, characterId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
