using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Sessoes;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public sealed class SessionsController(SessaoService sessoes) : ControllerBase
{
    [HttpPost("campaigns/{campaignId:guid}/sessions")]
    [ProducesResponseType<SessaoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Criar(Guid campaignId, CriarSessaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await sessoes.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, sessao => Created($"/api/sessions/{sessao.Id}", sessao));
    }

    /// <summary>
    /// upcoming=true (padrão): as que ainda não passaram, da mais próxima para a mais distante. upcoming=false: as que
    /// já passaram, da mais recente para a mais antiga. As canceladas não aparecem.
    /// </summary>
    [HttpGet("campaigns/{campaignId:guid}/sessions")]
    [ProducesResponseType<IReadOnlyList<SessaoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DaCampanha(Guid campaignId, [FromQuery] bool upcoming = true, CancellationToken cancellationToken = default)
    {
        var resultado = await sessoes.ListarDaCampanhaAsync(User.Id(), campaignId, upcoming, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// A agenda: as sessões em que o usuário é mestre ou convidado que se sobrepõem a [from, to), por início.
    /// from e to em ISO 8601 com fuso; no máximo 62 dias.
    /// </summary>
    [HttpGet("sessions")]
    [ProducesResponseType<IReadOnlyList<SessaoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Agenda([FromQuery] AgendaRequest request, CancellationToken cancellationToken) =>
        Ok(await sessoes.AgendaAsync(User.Id(), request, cancellationToken));

    [HttpGet("sessions/{id:guid}")]
    [ProducesResponseType<SessaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Detalhe(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await sessoes.DetalheAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, sessao => Ok(sessao));
    }

    [HttpPut("sessions/{id:guid}")]
    [ProducesResponseType<SessaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Editar(Guid id, EditarSessaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await sessoes.EditarAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, sessao => Ok(sessao));
    }

    /// <summary>
    /// A nova lista completa de convidados.
    /// </summary>
    [HttpPut("sessions/{id:guid}/invitees")]
    [ProducesResponseType<SessaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Convidados(Guid id, MudarConvidadosRequest request, CancellationToken cancellationToken)
    {
        var resultado = await sessoes.MudarConvidadosAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, sessao => Ok(sessao));
    }

    [HttpPost("sessions/{id:guid}/cancel")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Cancelar(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await sessoes.CancelarAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPatch("sessions/{id:guid}/invite")]
    [ProducesResponseType<SessaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Responder(Guid id, ResponderSessaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await sessoes.ResponderAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, sessao => Ok(sessao));
    }
}
