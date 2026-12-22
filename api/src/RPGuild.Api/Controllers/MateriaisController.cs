using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Materiais;

namespace RPGuild.Api.Controllers;

/// <summary>
/// O estoque de materiais da campanha de Fabula Ultima (Atlas Natural Fantasy, passo 15). Campanha de outro sistema: 409
/// materials_only_fu.
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/materials")]
public sealed class MateriaisController(MateriaisService materiais) : ControllerBase
{
    /// <summary>
    /// O estoque, por nome (qualquer membro).
    /// </summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<MaterialResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Listar(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await materiais.ListarAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// Só o mestre.
    /// </summary>
    [HttpPost]
    [ProducesResponseType<MaterialResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar(Guid campaignId, SalvarMaterialRequest request, CancellationToken cancellationToken)
    {
        var resultado = await materiais.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, m => StatusCode(StatusCodes.Status201Created, m));
    }

    [HttpPut("{materialId:guid}")]
    [ProducesResponseType<MaterialResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Editar(
        Guid campaignId, Guid materialId, SalvarMaterialRequest request, CancellationToken cancellationToken)
    {
        var resultado = await materiais.EditarAsync(User.Id(), campaignId, materialId, request, cancellationToken);
        return this.ParaResposta(resultado, m => Ok(m));
    }

    [HttpDelete("{materialId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Apagar(Guid campaignId, Guid materialId, CancellationToken cancellationToken)
    {
        var resultado = await materiais.ApagarAsync(User.Id(), campaignId, materialId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Só o mestre: do estoque para a ficha de um jogador.
    /// </summary>
    [HttpPost("{materialId:guid}/give")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Dar(
        Guid campaignId, Guid materialId, DarMaterialRequest request, CancellationToken cancellationToken)
    {
        var resultado = await materiais.DarAsync(User.Id(), campaignId, materialId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Só o mestre: da ficha de um jogador para o estoque.
    /// </summary>
    [HttpPost("take")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Recolher(Guid campaignId, RecolherMaterialRequest request, CancellationToken cancellationToken)
    {
        var resultado = await materiais.RecolherAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
