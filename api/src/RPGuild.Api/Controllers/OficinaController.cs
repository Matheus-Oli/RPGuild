using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Oficina;

namespace RPGuild.Api.Controllers;

/// <summary>
/// A oficina: as criações de cada pessoa, fora das campanhas, e as que ela salvou dos outros. Tudo exige login, até o link.
/// </summary>
[ApiController]
[Authorize]
[Route("api/workshop")]
public sealed class OficinaController(OficinaService oficina) : ControllerBase
{
    /// <summary>
    /// As minhas criações, públicas e privadas, da mais nova à mais antiga.
    /// </summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ItemDaOficinaResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken) =>
        Ok(await oficina.ListarMinhasAsync(User.Id(), cancellationToken));

    /// <summary>
    /// As públicas de todo mundo, em páginas de 24. A busca vale para o nome da criação e do autor.
    /// </summary>
    /// <param name="friends">true: só as dos meus amigos.</param>
    /// <param name="sort">popular: as mais salvas primeiro. Sem ele, as mais novas.</param>
    [HttpGet("community")]
    [ProducesResponseType<PaginaDaComunidadeResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Comunidade(
        CancellationToken cancellationToken,
        string? system = null,
        string? type = null,
        string? search = null,
        bool friends = false,
        string? sort = null,
        int page = 1)
    {
        var resultado = await oficina.ListarDaComunidadeAsync(
            User.Id(), system, type, search, friends, sort == "popular", page, cancellationToken);
        return this.ParaResposta(resultado, p => Ok(p));
    }

    [HttpPost]
    [ProducesResponseType<ItemDaOficinaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Publicar(PublicarItemRequest request, CancellationToken cancellationToken)
    {
        var resultado = await oficina.PublicarAsync(User.Id(), request, cancellationToken);
        return this.ParaResposta(resultado, i => StatusCode(StatusCodes.Status201Created, i));
    }

    /// <summary>
    /// Só o autor. As cópias salvas não mudam: quem salvou recebe a notificação workshop_item_updated.
    /// </summary>
    [HttpPut("{itemId:guid}")]
    [ProducesResponseType<ItemDaOficinaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Editar(Guid itemId, EditarItemRequest request, CancellationToken cancellationToken)
    {
        var resultado = await oficina.EditarAsync(User.Id(), itemId, request, cancellationToken);
        return this.ParaResposta(resultado, i => Ok(i));
    }

    [HttpPut("{itemId:guid}/visibility")]
    [ProducesResponseType<ItemDaOficinaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MudarVisibilidade(
        Guid itemId, VisibilidadeDoItemRequest request, CancellationToken cancellationToken)
    {
        var resultado = await oficina.MudarVisibilidadeAsync(User.Id(), itemId, request, cancellationToken);
        return this.ParaResposta(resultado, i => Ok(i));
    }

    [HttpDelete("{itemId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Apagar(Guid itemId, CancellationToken cancellationToken)
    {
        var resultado = await oficina.ApagarAsync(User.Id(), itemId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// As criações públicas da pessoa.
    /// </summary>
    [HttpGet("users/{nick}")]
    [ProducesResponseType<IReadOnlyList<ItemDaOficinaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ListarDe(string nick, CancellationToken cancellationToken)
    {
        var resultado = await oficina.ListarDeAsync(User.Id(), nick, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// A criação do link, pública ou privada.
    /// </summary>
    [HttpGet("link/{code}")]
    [ProducesResponseType<ItemDaOficinaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Ver(string code, CancellationToken cancellationToken)
    {
        var resultado = await oficina.VerAsync(User.Id(), code, cancellationToken);
        return this.ParaResposta(resultado, i => Ok(i));
    }

    /// <summary>
    /// Salva uma cópia (o mesmo botão do "gostei"). Salvar de novo não faz nada. A própria criação: 409.
    /// </summary>
    [HttpPost("link/{code}/save")]
    [ProducesResponseType<ItemDaOficinaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Salvar(string code, CancellationToken cancellationToken)
    {
        var resultado = await oficina.SalvarAsync(User.Id(), code, cancellationToken);
        return this.ParaResposta(resultado, i => Ok(i));
    }

    [HttpGet("saves")]
    [ProducesResponseType<IReadOnlyList<ItemSalvoResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> ListarSalvos(CancellationToken cancellationToken) =>
        Ok(await oficina.ListarSalvosAsync(User.Id(), cancellationToken));

    [HttpDelete("saves/{saveId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> TirarDosSalvos(Guid saveId, CancellationToken cancellationToken)
    {
        var resultado = await oficina.TirarDosSalvosAsync(User.Id(), saveId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Troca a cópia salva pela versão de agora do autor.
    /// </summary>
    [HttpPut("saves/{saveId:guid}/update")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AtualizarSalvo(Guid saveId, CancellationToken cancellationToken)
    {
        var resultado = await oficina.AtualizarSalvoAsync(User.Id(), saveId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Só o mestre: põe cópias das minhas criações e das salvas no homebrew da campanha, escondidas, e liga a seção.
    /// </summary>
    [HttpPost("/api/campaigns/{campaignId:guid}/homebrew/from-workshop")]
    [ProducesResponseType<LevadasDaOficinaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> LevarParaACampanha(
        Guid campaignId, LevarDaOficinaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await oficina.LevarParaACampanhaAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, r => Ok(r));
    }
}
