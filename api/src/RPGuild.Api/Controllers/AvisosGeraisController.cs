using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.AvisosGerais;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Os avisos da administração, do lado de quem recebe.
/// </summary>
[ApiController]
[Authorize]
[Route("api/announcements")]
public sealed class AvisosGeraisController(AvisosGeraisService avisos) : ControllerBase
{
    /// <summary>
    /// Os que a pessoa ainda não fechou, do mais antigo ao mais novo.
    /// </summary>
    [HttpGet("pending")]
    [ProducesResponseType<IReadOnlyList<AvisoGeralResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Pendentes(CancellationToken cancellationToken) =>
        Ok(await avisos.PendentesAsync(User.Id(), cancellationToken));

    [HttpGet("{id:guid}")]
    [ProducesResponseType<AvisoGeralResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Ver(Guid id, CancellationToken cancellationToken) =>
        this.ParaResposta(await avisos.VerAsync(id, cancellationToken), a => Ok(a));

    /// <summary>
    /// "Entendi": o pop-up não abre de novo para esta pessoa.
    /// </summary>
    [HttpPost("{id:guid}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Ler(Guid id, CancellationToken cancellationToken) =>
        this.ParaResposta(await avisos.MarcarLidoAsync(User.Id(), id, cancellationToken), _ => NoContent());
}

/// <summary>
/// A aba Avisos da Administração. Conta comum: 403 em tudo.
/// </summary>
[ApiController]
[Authorize(Policy = SoAdministrador.Politica)]
[Route("api/admin/announcements")]
public sealed class AdminAvisosController(AvisosGeraisService avisos) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<PaginaDeAvisosResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken, int page = 1) =>
        Ok(await avisos.ListarAsync(page, cancellationToken));

    /// <summary>
    /// Publica na hora ou, com publishAt no futuro, agenda.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Criar(AvisoGeralRequest request, CancellationToken cancellationToken)
    {
        await avisos.CriarAsync(User.Id(), request, cancellationToken);
        return NoContent();
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Editar(Guid id, AvisoGeralRequest request, CancellationToken cancellationToken) =>
        this.ParaResposta(await avisos.EditarAsync(User.Id(), id, request, cancellationToken), _ => NoContent());

    /// <summary>
    /// Tira do ar (ou cancela, se ainda não saiu).
    /// </summary>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Retirar(Guid id, CancellationToken cancellationToken) =>
        this.ParaResposta(await avisos.RetirarAsync(User.Id(), id, cancellationToken), _ => NoContent());
}
