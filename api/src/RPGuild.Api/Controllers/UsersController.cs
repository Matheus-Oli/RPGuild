using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Taberna;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/users")]
public sealed class UsersController(PerfilDeUsuarioService perfis) : ControllerBase
{
    // Sem diferenciar caixa, como a busca da Taberna. Nick que não existe (ou fora da regra) dá 404.
    [HttpGet("{nick}")]
    [ProducesResponseType<PerfilDeUsuarioResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Get(string nick, CancellationToken cancellationToken)
    {
        var resultado = await perfis.ObterAsync(User.Id(), nick, cancellationToken);
        return this.ParaResposta(resultado, Ok);
    }
}
