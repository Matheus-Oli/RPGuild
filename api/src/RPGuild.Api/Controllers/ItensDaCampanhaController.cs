using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.ItensDaCampanha;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Os itens que o mestre deixa disponíveis na campanha de D&amp;D 2024 (o jogador copia para a ficha pela aba "Do mestre").
/// Campanha de outro sistema: 409 campaign_items_only_dnd.
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/items")]
public sealed class ItensDaCampanhaController(ItensDaCampanhaService itens) : ControllerBase
{
    /// <summary>
    /// Os itens, por nome (qualquer membro).
    /// </summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ItemDaCampanhaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Listar(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await itens.ListarAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// Só o mestre.
    /// </summary>
    [HttpPost]
    [ProducesResponseType<ItemDaCampanhaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar(Guid campaignId, SalvarItemDaCampanhaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await itens.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, i => StatusCode(StatusCodes.Status201Created, i));
    }

    /// <summary>
    /// Só o mestre. As cópias que já estão nas fichas não mudam.
    /// </summary>
    [HttpPut("{itemId:guid}")]
    [ProducesResponseType<ItemDaCampanhaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Editar(
        Guid campaignId, Guid itemId, SalvarItemDaCampanhaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await itens.EditarAsync(User.Id(), campaignId, itemId, request, cancellationToken);
        return this.ParaResposta(resultado, i => Ok(i));
    }

    /// <summary>
    /// Só o mestre. As cópias que já estão nas fichas ficam.
    /// </summary>
    [HttpDelete("{itemId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Apagar(Guid campaignId, Guid itemId, CancellationToken cancellationToken)
    {
        var resultado = await itens.ApagarAsync(User.Id(), campaignId, itemId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
