using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.MapasMentais;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Os mapas mentais compartilhados da campanha. Todos da mesa editam; num mapa travado pelo mestre, a mudança de um
/// jogador recebe 403 mind_map_locked.
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/mind-maps")]
public sealed class MapasMentaisController(MapaMentalService mapas) : ControllerBase
{
    /// <summary>
    /// Os mapas, do mais antigo ao mais novo (qualquer membro).
    /// </summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<MapaMentalNaListaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Listar(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.ListarAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// O mapa com todos os itens (qualquer membro).
    /// </summary>
    [HttpGet("{mindMapId:guid}")]
    [ProducesResponseType<MapaMentalResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Ler(Guid campaignId, Guid mindMapId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.LerAsync(User.Id(), campaignId, mindMapId, cancellationToken);
        return this.ParaResposta(resultado, m => Ok(m));
    }

    /// <summary>
    /// Qualquer membro. O mapa nasce só com o item central, com o nome dele.
    /// </summary>
    [HttpPost]
    [ProducesResponseType<MapaMentalResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar(Guid campaignId, CriarMapaMentalRequest request, CancellationToken cancellationToken)
    {
        var resultado = await mapas.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, m => StatusCode(StatusCodes.Status201Created, m));
    }

    /// <summary>
    /// Muda o nome (qualquer membro) ou a trava (só o mestre). O que não vier fica como está.
    /// </summary>
    [HttpPatch("{mindMapId:guid}")]
    [ProducesResponseType<MapaMentalNaListaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Editar(
        Guid campaignId, Guid mindMapId, EditarMapaMentalRequest request, CancellationToken cancellationToken)
    {
        var resultado = await mapas.EditarAsync(User.Id(), campaignId, mindMapId, request, cancellationToken);
        return this.ParaResposta(resultado, m => Ok(m));
    }

    /// <summary>
    /// Mistura itens novos, alterados e apagados no mapa e devolve o que mudou de verdade, com a versão nova.
    /// </summary>
    [HttpPost("{mindMapId:guid}/changes")]
    [ProducesResponseType<MudancaDoMapaMental>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Mudar(
        Guid campaignId, Guid mindMapId, MudarMapaMentalRequest request, CancellationToken cancellationToken)
    {
        var resultado = await mapas.MudarConteudoAsync(User.Id(), campaignId, mindMapId, request, cancellationToken);
        return this.ParaResposta(resultado, m => Ok(m));
    }

    /// <summary>
    /// Só o mestre.
    /// </summary>
    [HttpDelete("{mindMapId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Apagar(Guid campaignId, Guid mindMapId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.ApagarAsync(User.Id(), campaignId, mindMapId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
