using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Notificacoes;

namespace RPGuild.Api.Controllers;

/// <summary>
/// Os avisos no aparelho (Web Push): cada navegador é ligado e desligado por si.
/// </summary>
[ApiController]
[Authorize]
[Route("api/push")]
public sealed class PushController(PushService push, IEnvioDePush envio) : ControllerBase
{
    [HttpGet("key")]
    [ProducesResponseType<ChaveDoPushResponse>(StatusCodes.Status200OK)]
    public IActionResult Chave() => Ok(new ChaveDoPushResponse(envio.ChavePublica));

    [HttpPut("subscription")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Ligar(LigarPushRequest request, CancellationToken cancellationToken)
    {
        await push.LigarAsync(User.Id(), request, cancellationToken);
        return NoContent();
    }

    [HttpDelete("subscription")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Desligar(DesligarPushRequest request, CancellationToken cancellationToken)
    {
        await push.DesligarAsync(User.Id(), request, cancellationToken);
        return NoContent();
    }
}
