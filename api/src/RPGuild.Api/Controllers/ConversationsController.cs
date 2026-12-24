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
public sealed class ConversationsController(ConversaService conversas, MensagensService mensagens, CartoesDaConversa cartoes) : ControllerBase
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

    /// <summary>
    /// A foto do grupo (só o dono). Com o path null, tira.
    /// </summary>
    [HttpPut("{id:guid}/image")]
    [ProducesResponseType<ConversaResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> TrocarFoto(Guid id, FotoDoGrupoRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.TrocarFotoAsync(User.Id(), id, request, cancellationToken), Ok);

    /// <summary>
    /// Para de avisar a pessoa das mensagens novas (menos das que a mencionam), ou volta a avisar.
    /// </summary>
    [HttpPut("{id:guid}/mute")]
    [ProducesResponseType<ConversaResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Silenciar(Guid id, SilenciarRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.SilenciarAsync(User.Id(), id, request, cancellationToken), Ok);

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
        this.ParaResposta(await mensagens.ListarAsync(User.Id(), id, request, cancellationToken), Ok);

    [HttpPost("{id:guid}/messages")]
    [ProducesResponseType<MensagemResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Enviar(Guid id, EnviarMensagemRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(
            await conversas.EnviarAsync(User.Id(), id, request, cancellationToken),
            mensagem => StatusCode(StatusCodes.Status201Created, mensagem));

    /// <summary>
    /// Procura no texto das mensagens, sem diferenciar maiúsculas nem acentos.
    /// </summary>
    [HttpGet("{id:guid}/messages/search")]
    [ProducesResponseType<PaginaDeMensagensResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Buscar(Guid id, [FromQuery] BuscarMensagensRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await mensagens.BuscarAsync(User.Id(), id, request, cancellationToken), Ok);

    [HttpGet("{id:guid}/messages/pinned")]
    [ProducesResponseType<IReadOnlyList<MensagemResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Fixadas(Guid id, CancellationToken cancellationToken) =>
        this.ParaResposta(await mensagens.FixadasAsync(User.Id(), id, cancellationToken), Ok);

    /// <summary>
    /// As rolagens, fichas e documentos que a pessoa pode mandar nesta conversa.
    /// </summary>
    [HttpGet("{id:guid}/cards")]
    [ProducesResponseType<ParaMandarResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> ParaMandar(Guid id, CancellationToken cancellationToken) =>
        this.ParaResposta(await cartoes.ParaMandarAsync(User.Id(), id, cancellationToken), Ok);

    [HttpPut("{id:guid}/messages/{messageId:guid}")]
    [ProducesResponseType<MensagemResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Editar(
        Guid id, Guid messageId, EditarMensagemRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await mensagens.EditarAsync(User.Id(), id, messageId, request, cancellationToken), Ok);

    /// <summary>
    /// Põe, troca ou tira (emoji null) a reação da pessoa.
    /// </summary>
    [HttpPut("{id:guid}/messages/{messageId:guid}/reaction")]
    [ProducesResponseType<MensagemResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Reagir(Guid id, Guid messageId, ReagirRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await mensagens.ReagirAsync(User.Id(), id, messageId, request, cancellationToken), Ok);

    /// <summary>
    /// Se a pessoa pode numa das datas da votação do melhor dia. Com a resposta null, tira o voto.
    /// </summary>
    [HttpPut("{id:guid}/messages/{messageId:guid}/vote")]
    [ProducesResponseType<MensagemResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Votar(Guid id, Guid messageId, VotarRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await mensagens.VotarAsync(User.Id(), id, messageId, request, cancellationToken), Ok);

    [HttpPut("{id:guid}/messages/{messageId:guid}/poll")]
    [ProducesResponseType<MensagemResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> EncerrarEnquete(
        Guid id, Guid messageId, EncerrarEnqueteRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await mensagens.EncerrarEnqueteAsync(User.Id(), id, messageId, request, cancellationToken), Ok);

    [HttpPut("{id:guid}/messages/{messageId:guid}/pin")]
    [ProducesResponseType<MensagemResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Fixar(Guid id, Guid messageId, FixarRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await mensagens.FixarAsync(User.Id(), id, messageId, request, cancellationToken), Ok);

    [HttpDelete("{id:guid}/messages/{messageId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ApagarMensagem(Guid id, Guid messageId, CancellationToken cancellationToken) =>
        this.ParaResposta(await mensagens.ApagarAsync(User.Id(), id, messageId, cancellationToken), _ => NoContent());

    [HttpPost("{id:guid}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Ler(Guid id, LerConversaRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await conversas.LerAsync(User.Id(), id, request, cancellationToken), _ => NoContent());
}
