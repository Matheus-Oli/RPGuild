using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.LinksDeConvite;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Os links de convite: o de amizade do usuário, o da campanha (só o mestre) e o que quem abre um link faz com ele.
/// </summary>
[ApiController]
[Authorize]
public sealed class InviteLinksController(LinkDeConviteService links) : ControllerBase
{
    private const string DeAmizade = "api/friends/invite-link";
    private const string DaCampanha = "api/campaigns/{campaignId:guid}/invite-link";
    private const string Aberto = "api/invite-links/{code}";

    /// <summary>
    /// {link: null} quando não há link ativo.
    /// </summary>
    [HttpGet(DeAmizade)]
    [HttpGet(DaCampanha)]
    [ProducesResponseType<LinkAtivo>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Ver(CancellationToken cancellationToken) =>
        this.ParaResposta(await links.VerAtivoAsync(User.Id(), DaRota(), cancellationToken), Ok);

    /// <summary>
    /// Gera um link novo; o anterior para de funcionar.
    /// </summary>
    [HttpPost(DeAmizade)]
    [HttpPost(DaCampanha)]
    [ProducesResponseType<LinkDeConviteResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Gerar(CancellationToken cancellationToken) =>
        this.ParaResposta(
            await links.GerarAsync(User.Id(), DaRota(), cancellationToken), link => StatusCode(StatusCodes.Status201Created, link));

    [HttpDelete(DeAmizade)]
    [HttpDelete(DaCampanha)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Desativar(CancellationToken cancellationToken) =>
        this.ParaResposta(await links.DesativarAsync(User.Id(), DaRota(), cancellationToken), _ => NoContent());

    [HttpGet(Aberto)]
    [ProducesResponseType<ConviteDoLinkResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Abrir(string code, CancellationToken cancellationToken) =>
        this.ParaResposta(await links.AbrirAsync(User.Id(), code, cancellationToken), Ok);

    /// <summary>
    /// Sem login: a Pages Function do site monta com isto a prévia do link (web/functions/convite).
    /// </summary>
    [AllowAnonymous]
    [HttpGet(Aberto + "/preview")]
    [ProducesResponseType<PreviaDoLinkResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Previa(string code, CancellationToken cancellationToken) =>
        this.ParaResposta(await links.PreviaAsync(code, cancellationToken), Ok);

    [HttpPost(Aberto + "/accept")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Aceitar(string code, CancellationToken cancellationToken) =>
        this.ParaResposta(await links.AceitarAsync(User.Id(), code, cancellationToken), _ => NoContent());

    // Só a rota decide o alvo: um campaignId na query do link de amizade não conta.
    private Guid? DaRota() => RouteData.Values.TryGetValue("campaignId", out var id) ? Guid.Parse((string)id!) : null;
}
