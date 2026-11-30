using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Tours;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/me/tours")]
public sealed class ToursController(TourService tours) : ControllerBase
{
    [HttpPut("{tour}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> MarcarVisto(string tour, MarcarTourVistoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await tours.MarcarVistoAsync(User.Id(), tour, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
