using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Voz;

namespace RPGuild.Api.Controllers;

/// <summary>
/// A chamada de voz da campanha. Entrar, sair e o mudo passam pelo hub (/hubs/notifications), que avisa as mudanças com o
/// CallChanged; aqui fica só a leitura de quem está nela.
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/call")]
public sealed class ChamadaController(ChamadaService chamadas) : ControllerBase
{
    /// <summary>
    /// Quem está na chamada agora (qualquer membro). Sem ninguém, a lista vem vazia.
    /// </summary>
    [HttpGet]
    [ProducesResponseType<ChamadaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obter(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await chamadas.ObterAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, c => Ok(c));
    }
}
