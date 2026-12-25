using Microsoft.AspNetCore.Authorization;
using RPGuild.Application.Moderacao;

namespace RPGuild.Api.Http;

/// <summary>
/// A política das rotas da Administração. Confere no banco a cada requisição, e não no token: tirar a marca da conta vale na hora.
/// </summary>
public sealed class SoAdministrador : IAuthorizationRequirement
{
    public const string Politica = "Administrador";
}

public sealed class SoAdministradorHandler(IModeracaoRepository moderacao) : AuthorizationHandler<SoAdministrador>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, SoAdministrador requirement)
    {
        if (context.User.Identity?.IsAuthenticated == true
            && await moderacao.EhAdministradorAsync(context.User.Id(), CancellationToken.None))
        {
            context.Succeed(requirement);
        }
    }
}
