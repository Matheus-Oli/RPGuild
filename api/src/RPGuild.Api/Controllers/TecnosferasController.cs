using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Tecnosferas;

namespace RPGuild.Api.Controllers;

/// <summary>
/// O baú de tecnosferas da campanha de Fabula Ultima (Atlas Techno Fantasy, passo 16). Campanha de outro sistema: 409
/// materials_only_fu (o mesmo código dos materiais).
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/technospheres")]
public sealed class TecnosferasController(BauService bau) : ControllerBase
{
    /// <summary>
    /// O baú (qualquer membro).
    /// </summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<EsferaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Listar(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await bau.ListarAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// Só o mestre.
    /// </summary>
    [HttpPost]
    [ProducesResponseType<EsferaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar(Guid campaignId, SalvarEsferaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await bau.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, e => StatusCode(StatusCodes.Status201Created, e));
    }

    [HttpPut("{esferaId:guid}")]
    [ProducesResponseType<EsferaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Editar(
        Guid campaignId, Guid esferaId, SalvarEsferaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await bau.EditarAsync(User.Id(), campaignId, esferaId, request, cancellationToken);
        return this.ParaResposta(resultado, e => Ok(e));
    }

    [HttpDelete("{esferaId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Apagar(Guid campaignId, Guid esferaId, CancellationToken cancellationToken)
    {
        var resultado = await bau.ApagarAsync(User.Id(), campaignId, esferaId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Do baú para uma ficha: o mestre, para qualquer ficha de jogador; um jogador, só para a própria.
    /// </summary>
    [HttpPost("{esferaId:guid}/take")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Pegar(
        Guid campaignId, Guid esferaId, PegarEsferaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await bau.PegarAsync(User.Id(), campaignId, esferaId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Da ficha para o baú (o mesmo critério de quem pode mexer na ficha).
    /// </summary>
    [HttpPost("store")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Guardar(Guid campaignId, GuardarEsferaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await bau.GuardarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
