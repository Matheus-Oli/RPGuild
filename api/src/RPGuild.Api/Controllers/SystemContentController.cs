using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Conteudo;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Catálogo do Conteúdo D&amp;D (SRD): qualquer usuário autenticado lê. Todas as respostas têm ETag; com If-None-Match
/// igual, 304.
/// </summary>
[ApiController]
[Authorize]
[Route("api/systems/{systemSlug}/content")]
public sealed class SystemContentController(CatalogoService catalogo) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Lista leve de um tipo de conteúdo")]
    [EndpointDescription(
        "type obrigatório; origin (2024 | legacy) opcional, sem ele vêm as duas. q (mín. 2 caracteres) busca no nome e no originalName, " +
        "sem acento e sem diferenciar maiúsculas. Filtros por tipo: spell (level, school, class), equipment (kind), " +
        "magicItem (rarity, inclusive byVariant; varies acha os de raridade variável), monster (cr, creatureType), feat (category), feature (class: a classe dona). " +
        "Filtro de outro tipo é 400. Sem paginação, ordenado pelo nome sem acento. ETag; If-None-Match igual → 304.")]
    [ProducesResponseType<IReadOnlyList<ItemDoCatalogoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status304NotModified)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Listar(string systemSlug, [FromQuery] ListarConteudoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await catalogo.ListarAsync(systemSlug, request, this.EtagsDoCliente(), cancellationToken);
        return this.ParaResposta(resultado, this.ComEtag);
    }

    [HttpGet("{type}/{origin}/{slug}")]
    [EndpointSummary("Registro completo")]
    [EndpointDescription("type, slug, origin, name, version e data inteiro. ETag; If-None-Match igual → 304.")]
    [ProducesResponseType<ConteudoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status304NotModified)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Detalhe(string systemSlug, string type, string origin, string slug, CancellationToken cancellationToken)
    {
        var resultado = await catalogo.DetalheAsync(systemSlug, type, origin, slug, this.EtagsDoCliente(), cancellationToken);
        return this.ParaResposta(resultado, this.ComEtag);
    }

    [HttpPost("batch")]
    [EndpointSummary("Vários registros completos de uma vez")]
    [EndpointDescription(
        $"Só leitura (POST por causa do corpo). Até 500 refs {{type, slug, origin}}; repetidas contam uma vez. " +
        "items na ordem das refs; notFound com as que não existem. ETag; If-None-Match igual → 304.")]
    [ProducesResponseType<LoteDeConteudoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status304NotModified)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Lote(string systemSlug, LoteDeConteudoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await catalogo.LoteAsync(systemSlug, request, this.EtagsDoCliente(), cancellationToken);
        return this.ParaResposta(resultado, this.ComEtag);
    }
}
