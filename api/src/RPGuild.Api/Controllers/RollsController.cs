using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Rolagens;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public sealed class RollsController(RolagemService rolagens, BandejaService bandejas, PedidoDeTesteService pedidos) : ControllerBase
{
    [HttpPost("campaigns/{campaignId:guid}/rolls")]
    [ProducesResponseType<RolagemCriadaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Rolar(Guid campaignId, RolarRequest request, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.RolarAsync(User.Id(), campaignId, request, cancellationToken);

        // Sem GET de uma rolagem só, então sem Location.
        return this.ParaResposta(resultado, rolagem => StatusCode(StatusCodes.Status201Created, rolagem));
    }

    /// <summary>
    /// Quem rolou revela o resultado da rolagem escondida (ou oculta, ou cega) para todos. Não tem volta.
    /// </summary>
    [HttpPost("campaigns/{campaignId:guid}/rolls/{rollId:guid}/reveal")]
    [ProducesResponseType<RolagemResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Revelar(Guid campaignId, Guid rollId, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.RevelarAsync(User.Id(), campaignId, rollId, cancellationToken);
        return this.ParaResposta(resultado, rolagem => Ok(rolagem));
    }

    /// <summary>
    /// Call of Cthulhu: quem rolou gasta pontos de Sorte para baixar o resultado 1 para 1, depois de rolar. O nível de
    /// sucesso muda para todos (RollUpdated); a Sorte da ficha o front baixa.
    /// </summary>
    [HttpPost("campaigns/{campaignId:guid}/rolls/{rollId:guid}/luck")]
    [ProducesResponseType<RolagemResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> GastarSorte(Guid campaignId, Guid rollId, GastarSorteRequest request, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.GastarSorteAsync(User.Id(), campaignId, rollId, request, cancellationToken);
        return this.ParaResposta(resultado, rolagem => Ok(rolagem));
    }

    /// <summary>
    /// Fabula Ultima: quem rolou invoca um Trait e rola de novo um ou os dois dados do Check. É uma rolagem nova
    /// (RollCreated), ligada à anterior (RollUpdated); o Fabula Point a ficha desconta.
    /// </summary>
    [HttpPost("campaigns/{campaignId:guid}/rolls/{rollId:guid}/trait")]
    [ProducesResponseType<RolagemCriadaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> InvocarTrait(Guid campaignId, Guid rollId, InvocarTraitRequest request, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.InvocarTraitAsync(User.Id(), campaignId, rollId, request, cancellationToken);
        return this.ParaResposta(resultado, rolagem => StatusCode(StatusCodes.Status201Created, rolagem));
    }

    /// <summary>
    /// Fabula Ultima: quem rolou invoca um Bond e soma a força dele ao total do Check, uma vez (RollUpdated); o Fabula
    /// Point a ficha desconta.
    /// </summary>
    [HttpPost("campaigns/{campaignId:guid}/rolls/{rollId:guid}/bond")]
    [ProducesResponseType<RolagemResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> InvocarBond(Guid campaignId, Guid rollId, InvocarBondRequest request, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.InvocarBondAsync(User.Id(), campaignId, rollId, request, cancellationToken);
        return this.ParaResposta(resultado, rolagem => Ok(rolagem));
    }

    /// <summary>
    /// Fabula Ultima: quem tirou um Critical Success anota a Opportunity escolhida (p. 41); pode trocar enquanto o Check
    /// não for rolado de novo (RollUpdated).
    /// </summary>
    [HttpPost("campaigns/{campaignId:guid}/rolls/{rollId:guid}/opportunity")]
    [ProducesResponseType<RolagemResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AnotarOportunidade(
        Guid campaignId, Guid rollId, AnotarOportunidadeRequest request, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.AnotarOportunidadeAsync(User.Id(), campaignId, rollId, request, cancellationToken);
        return this.ParaResposta(resultado, rolagem => Ok(rolagem));
    }

    /// <summary>
    /// Fabula Ultima: o que o resultado de um Estudo libera da ficha do NPC (faixas 7+, 10+ e 13+).
    /// </summary>
    [HttpGet("campaigns/{campaignId:guid}/rolls/{rollId:guid}/study")]
    [ProducesResponseType<JsonElement>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Estudo(Guid campaignId, Guid rollId, CancellationToken cancellationToken)
    {
        var resultado = await rolagens.EstudoAsync(User.Id(), campaignId, rollId, cancellationToken);
        return this.ParaResposta(resultado, estudo => Ok(estudo));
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
    [ProducesResponseType<ItemDoFeedResponse[]>(StatusCodes.Status200OK)]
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

    [HttpPut("campaigns/{campaignId:guid}/tray")]
    [ProducesResponseType<ModoDaBandejaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MudarModo(Guid campaignId, MudarModoDaBandejaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await bandejas.MudarModoAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, modo => Ok(modo));
    }

    [HttpPut("campaigns/{campaignId:guid}/tray/targets")]
    [ProducesResponseType<AlvosDoConflitoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> TrocarAlvos(Guid campaignId, TrocarAlvosDoConflitoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await bandejas.TrocarAlvosAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, alvos => Ok(alvos));
    }

    [HttpPost("campaigns/{campaignId:guid}/roll-requests")]
    [ProducesResponseType<PedidoDeTesteResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Pedir(Guid campaignId, CriarPedidoDeTesteRequest request, CancellationToken cancellationToken)
    {
        var resultado = await pedidos.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, pedido => Created($"/api/campaigns/{campaignId}/roll-requests/current", pedido));
    }

    [HttpPost("campaigns/{campaignId:guid}/roll-requests/{requestId:guid}/close")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> EncerrarPedido(Guid campaignId, Guid requestId, CancellationToken cancellationToken)
    {
        var resultado = await pedidos.EncerrarAsync(User.Id(), campaignId, requestId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// O pedido aberto, ou null (200 com corpo null).
    /// </summary>
    [HttpGet("campaigns/{campaignId:guid}/roll-requests/current")]
    [ProducesResponseType<PedidoDeTesteResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> PedidoAtual(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await pedidos.AtualAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, pedido => new JsonResult(pedido));
    }
}
