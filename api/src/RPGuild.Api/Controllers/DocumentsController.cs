using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Documentos;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public sealed class DocumentsController(ArvoreDeDocumentos arvores, PastaService pastas, DocumentoService documentos) : ControllerBase
{
    [HttpGet("campaigns/{campaignId:guid}/documents/tree")]
    [ProducesResponseType<ArvoreDeDocumentosResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Arvore(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await arvores.ArvoreAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, arvore => Ok(arvore));
    }

    [HttpPost("campaigns/{campaignId:guid}/documents/move")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Mover(Guid campaignId, MoverItemRequest request, CancellationToken cancellationToken)
    {
        var resultado = await arvores.MoverAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPost("campaigns/{campaignId:guid}/folders")]
    [ProducesResponseType<PastaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CriarPasta(Guid campaignId, CriarPastaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await pastas.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, pasta => Created($"/api/folders/{pasta.Id}", pasta));
    }

    [HttpPut("folders/{id:guid}")]
    [ProducesResponseType<PastaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RenomearPasta(Guid id, RenomearPastaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await pastas.RenomearAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, pasta => Ok(pasta));
    }

    [HttpDelete("folders/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ExcluirPasta(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await pastas.ExcluirAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPost("campaigns/{campaignId:guid}/documents")]
    [ProducesResponseType<DocumentoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Criar(Guid campaignId, CriarDocumentoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await documentos.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, documento => Created($"/api/documents/{documento.Id}", documento));
    }

    [HttpGet("documents/{id:guid}")]
    [ProducesResponseType<DocumentoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Detalhe(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await documentos.DetalheAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, documento => Ok(documento));
    }

    [HttpPut("documents/{id:guid}")]
    [ProducesResponseType<DocumentoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Salvar(Guid id, SalvarDocumentoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await documentos.SalvarAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, documento => Ok(documento));
    }

    [HttpPut("documents/{id:guid}/journal")]
    [ProducesResponseType<DocumentoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> MarcarDiario(Guid id, MarcarDiarioRequest request, CancellationToken cancellationToken)
    {
        var resultado = await documentos.MarcarDiarioAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, documento => Ok(documento));
    }

    [HttpDelete("documents/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Excluir(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await documentos.ExcluirAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
