using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Moderacao;

namespace RPGuild.Api.Controllers;

/// <summary>
/// A página Administração. Conta comum: 403 em tudo.
/// </summary>
[ApiController]
[Authorize(Policy = SoAdministrador.Politica)]
[Route("api/admin")]
public sealed class AdminController(AdministracaoService administracao) : ControllerBase
{
    /// <summary>
    /// As criações com denúncias abertas, com todas as denúncias de cada uma.
    /// </summary>
    [HttpGet("reports")]
    [ProducesResponseType<IReadOnlyList<CriacaoDenunciadaResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> ListarAbertas(CancellationToken cancellationToken) =>
        Ok(await administracao.ListarAbertasAsync(cancellationToken));

    /// <summary>
    /// O e-mail que o autor receberia, sem mandar nada. 204 se a decisão não manda e-mail.
    /// </summary>
    [HttpPost("reports/{itemId:guid}/preview")]
    [ProducesResponseType<EmailDaDecisaoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> VerEmail(Guid itemId, DecidirRequest request, CancellationToken cancellationToken)
    {
        var resultado = await administracao.VerEmailAsync(itemId, request, cancellationToken);
        return this.ParaResposta(resultado, e => e is null ? NoContent() : Ok(e));
    }

    /// <summary>
    /// Resolve todas as denúncias abertas da criação.
    /// </summary>
    [HttpPost("reports/{itemId:guid}/decision")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Decidir(Guid itemId, DecidirRequest request, CancellationToken cancellationToken)
    {
        var resultado = await administracao.DecidirAsync(User.Id(), itemId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// As decisões, em páginas de 30.
    /// </summary>
    /// <param name="appealed">true: só as contestações esperando resposta. Sem ele, o que já foi resolvido.</param>
    [HttpGet("decisions")]
    [ProducesResponseType<PaginaDeDecisoesResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> ListarDecisoes(CancellationToken cancellationToken, bool appealed = false, int page = 1) =>
        Ok(await administracao.ListarDecisoesAsync(appealed, page, cancellationToken));

    [HttpPost("decisions/{decisionId:guid}/appeal-answer")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ResponderContestacao(
        Guid decisionId, ResponderContestacaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await administracao.ResponderContestacaoAsync(User.Id(), decisionId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// O que os administradores fizeram, em páginas de 30.
    /// </summary>
    [HttpGet("history")]
    [ProducesResponseType<PaginaDoHistoricoResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> ListarHistorico(CancellationToken cancellationToken, int page = 1) =>
        Ok(await administracao.ListarHistoricoAsync(page, cancellationToken));
}
