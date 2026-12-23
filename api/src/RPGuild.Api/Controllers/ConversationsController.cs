using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Conversas;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Conversas entre dois amigos, grupos de amigos e o chat de cada campanha.
/// </summary>
[ApiController]
[Authorize]
[Route("api/conversations")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class ConversationsController(ConversaService conversas) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ConversaResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken) =>
        Ok(await conversas.ListarAsync(User.Id(), cancellationToken));

    [HttpGet("{id:guid}")]
    [ProducesResponseType<ConversaResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Obter(Guid id, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.ObterAsync(User.Id(), id, cancellationToken), Ok);

    /// <summary>
    /// O chat da campanha (mestre e jogadores). 404 com o chat desligado.
    /// </summary>
    [HttpGet("campaigns/{campaignId:guid}")]
    [ProducesResponseType<ConversaResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> DaCampanha(Guid campaignId, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.DaCampanhaAsync(User.Id(), campaignId, cancellationToken), Ok);

    [HttpPost("direct")]
    [ProducesResponseType<ConversaResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Abrir(AbrirConversaRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.AbrirComAsync(User.Id(), request.UserId, cancellationToken), Ok);

    [HttpPost("groups")]
    [ProducesResponseType<ConversaResponse>(StatusCodes.Status201Created)]
    public async Task<IActionResult> CriarGrupo(CriarGrupoRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(
            await conversas.CriarGrupoAsync(User.Id(), request, cancellationToken),
            grupo => StatusCode(StatusCodes.Status201Created, grupo));

    [HttpPut("{id:guid}")]
    [ProducesResponseType<ConversaResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Renomear(Guid id, RenomearGrupoRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.RenomearAsync(User.Id(), id, request, cancellationToken), Ok);

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ExcluirGrupo(Guid id, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.ExcluirGrupoAsync(User.Id(), id, cancellationToken), _ => NoContent());

    [HttpPost("{id:guid}/members")]
    [ProducesResponseType<ConversaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Adicionar(Guid id, AdicionarAoGrupoRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.AdicionarAsync(User.Id(), id, request, cancellationToken), Ok);

    /// <summary>
    /// Com o próprio id, sai do grupo.
    /// </summary>
    [HttpDelete("{id:guid}/members/{userId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Tirar(Guid id, Guid userId, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.TirarAsync(User.Id(), id, userId, cancellationToken), _ => NoContent());

    [HttpGet("{id:guid}/messages")]
    [ProducesResponseType<PaginaDeMensagensResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Mensagens(Guid id, [FromQuery] ListarMensagensRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.MensagensAsync(User.Id(), id, request, cancellationToken), Ok);

    [HttpPost("{id:guid}/messages")]
    [ProducesResponseType<MensagemResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Enviar(Guid id, EnviarMensagemRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(
            await conversas.EnviarAsync(User.Id(), id, request, cancellationToken),
            mensagem => StatusCode(StatusCodes.Status201Created, mensagem));

    [HttpDelete("{id:guid}/messages/{messageId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ApagarMensagem(Guid id, Guid messageId, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.ApagarMensagemAsync(User.Id(), id, messageId, cancellationToken), _ => NoContent());

    [HttpPost("{id:guid}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Ler(Guid id, LerConversaRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.LerAsync(User.Id(), id, request, cancellationToken), _ => NoContent());
}
