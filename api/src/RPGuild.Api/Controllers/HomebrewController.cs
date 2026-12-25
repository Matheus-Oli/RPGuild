using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Homebrew;

namespace RPGuild.Api.Controllers;

/// <summary>
/// O homebrew da campanha: armas, magias, itens, espécies, classes… criados pelo mestre, conforme o sistema.
/// Sistema sem homebrew: 409 homebrew_unavailable.
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/homebrew")]
public sealed class HomebrewController(HomebrewService homebrew) : ControllerBase
{
    /// <summary>
    /// Por nome. O mestre vê tudo; o jogador, só o que foi liberado.
    /// </summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<CriacaoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Listar(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await homebrew.ListarAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// Só o mestre. Nasce escondida.
    /// </summary>
    [HttpPost]
    [ProducesResponseType<CriacaoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar(Guid campaignId, CriarCriacaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await homebrew.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, c => StatusCode(StatusCodes.Status201Created, c));
    }

    /// <summary>
    /// Só o mestre. As cópias que já estão nas fichas não mudam.
    /// </summary>
    [HttpPut("{homebrewId:guid}")]
    [ProducesResponseType<CriacaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Editar(
        Guid campaignId, Guid homebrewId, EditarCriacaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await homebrew.EditarAsync(User.Id(), campaignId, homebrewId, request, cancellationToken);
        return this.ParaResposta(resultado, c => Ok(c));
    }

    /// <summary>
    /// Só o mestre: mostra para os jogadores ou volta a esconder.
    /// </summary>
    [HttpPut("{homebrewId:guid}/visibility")]
    [ProducesResponseType<CriacaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Liberar(
        Guid campaignId, Guid homebrewId, LiberarCriacaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await homebrew.LiberarAsync(User.Id(), campaignId, homebrewId, request, cancellationToken);
        return this.ParaResposta(resultado, c => Ok(c));
    }

    /// <summary>
    /// Só o mestre: põe uma cópia na ficha. O que se escolhe na criação da ficha não se dá (409).
    /// </summary>
    [HttpPost("{homebrewId:guid}/give")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Dar(
        Guid campaignId, Guid homebrewId, DarCriacaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await homebrew.DarAsync(User.Id(), campaignId, homebrewId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Só o mestre. As cópias que já estão nas fichas ficam.
    /// </summary>
    [HttpDelete("{homebrewId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Apagar(Guid campaignId, Guid homebrewId, CancellationToken cancellationToken)
    {
        var resultado = await homebrew.ApagarAsync(User.Id(), campaignId, homebrewId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
