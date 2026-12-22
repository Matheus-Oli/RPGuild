using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Materiais;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Os pedidos de fabricação de itens raros (Atlas Natural Fantasy, passo 15): o dono da ficha pede, o mestre aprova ou
/// recusa. Campanha de outro sistema: 409 materials_only_fu.
/// </summary>
[ApiController]
[Authorize]
[Route("api")]
public sealed class FabricacaoController(FabricacaoService fabricacao) : ControllerBase
{
    /// <summary>
    /// O mestre vê todos os pedidos; o jogador, só os dele. Os mais novos primeiro.
    /// </summary>
    [HttpGet("campaigns/{campaignId:guid}/crafting-requests")]
    [ProducesResponseType<IReadOnlyList<PedidoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Listar(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await fabricacao.ListarAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// Só o dono da ficha de um jogador. Não mexe na ficha: só a aprovação do mestre mexe.
    /// </summary>
    [HttpPost("characters/{characterId:guid}/crafting-requests")]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar(Guid characterId, CriarPedidoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fabricacao.CriarAsync(User.Id(), characterId, request, cancellationToken);
        return this.ParaResposta(resultado, p => StatusCode(StatusCodes.Status201Created, p));
    }

    /// <summary>
    /// Só o mestre. Tira os materiais e o zenit do artesão NPC da ficha e põe o item na mochila.
    /// </summary>
    [HttpPost("campaigns/{campaignId:guid}/crafting-requests/{requestId:guid}/approve")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Aprovar(Guid campaignId, Guid requestId, CancellationToken cancellationToken)
    {
        var resultado = await fabricacao.AprovarAsync(User.Id(), campaignId, requestId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPost("campaigns/{campaignId:guid}/crafting-requests/{requestId:guid}/reject")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Recusar(
        Guid campaignId, Guid requestId, RecusarPedidoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fabricacao.RecusarAsync(User.Id(), campaignId, requestId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// O dono cancela o pedido pendente dele.
    /// </summary>
    [HttpDelete("campaigns/{campaignId:guid}/crafting-requests/{requestId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Cancelar(Guid campaignId, Guid requestId, CancellationToken cancellationToken)
    {
        var resultado = await fabricacao.CancelarAsync(User.Id(), campaignId, requestId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
