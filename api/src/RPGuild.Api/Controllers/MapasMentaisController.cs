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

    /// <summary>
    /// As versões guardadas, da mais nova à mais antiga.
    /// </summary>
    [HttpGet("{mindMapId:guid}/versions")]
    [ProducesResponseType<IReadOnlyList<VersaoNaListaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Versoes(
        Guid campaignId, Guid mindMapId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.VersoesAsync(User.Id(), campaignId, mindMapId, cancellationToken);
        return this.ParaResposta(resultado, v => Ok(v));
    }

    /// <summary>
    /// Uma versão inteira, para ver antes de voltar.
    /// </summary>
    [HttpGet("{mindMapId:guid}/versions/{versionId:guid}")]
    [ProducesResponseType<VersaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Versao(
        Guid campaignId, Guid mindMapId, Guid versionId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.VersaoAsync(User.Id(), campaignId, mindMapId, versionId, cancellationToken);
        return this.ParaResposta(resultado, v => Ok(v));
    }

    /// <summary>
    /// O mapa volta a ser como na versão; o estado de agora fica guardado como outra.
    /// </summary>
    [HttpPost("{mindMapId:guid}/versions/{versionId:guid}/restore")]
    [ProducesResponseType<MudancaDoMapaMental>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> VoltarPara(
        Guid campaignId, Guid mindMapId, Guid versionId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.VoltarParaAsync(User.Id(), campaignId, mindMapId, versionId, cancellationToken);
        return this.ParaResposta(resultado, m => Ok(m));
    }

    /// <summary>
    /// Os comentários de todos os itens, do mais antigo ao mais novo.
    /// </summary>
    [HttpGet("{mindMapId:guid}/comments")]
    [ProducesResponseType<IReadOnlyList<ComentarioResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Comentarios(
        Guid campaignId, Guid mindMapId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.ComentariosAsync(User.Id(), campaignId, mindMapId, cancellationToken);
        return this.ParaResposta(resultado, c => Ok(c));
    }

    /// <summary>
    /// Comenta num item.
    /// </summary>
    [HttpPost("{mindMapId:guid}/comments")]
    [ProducesResponseType<ComentarioResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Comentar(
        Guid campaignId, Guid mindMapId, ComentarRequest request, CancellationToken cancellationToken)
    {
        var resultado = await mapas.ComentarAsync(User.Id(), campaignId, mindMapId, request, cancellationToken);
        return this.ParaResposta(resultado, c => StatusCode(StatusCodes.Status201Created, c));
    }

    /// <summary>
    /// O autor ou o mestre.
    /// </summary>
    [HttpDelete("{mindMapId:guid}/comments/{commentId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ApagarComentario(
        Guid campaignId, Guid mindMapId, Guid commentId, CancellationToken cancellationToken)
    {
        var resultado = await mapas.ApagarComentarioAsync(User.Id(), campaignId, mindMapId, commentId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
