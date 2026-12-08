using RPGuild.Application.Comum;

namespace RPGuild.Application.Contas;

public interface IAuthService
{
    Task<Resultado<UsuarioResponse>> RegistrarAsync(RegistrarRequest request, CancellationToken cancellationToken);

    Task<Resultado<SessaoAutenticada>> LoginAsync(LoginRequest request, CancellationToken cancellationToken);

    Task<Resultado<SessaoAutenticada>> RenovarAsync(string? refreshToken, CancellationToken cancellationToken);

    /// <summary>
    /// Se o nick (já validado pela regra do cadastro) está livre, sem diferenciar caixa.
    /// </summary>
    Task<NickDisponivelResponse> NickDisponivelAsync(NickDisponivelRequest request, CancellationToken cancellationToken);

    /// <summary>
    /// Responde sempre sem erro de conta: sem conta para o e-mail, não manda nada (só loga, com o e-mail mascarado).
    /// </summary>
    Task<Resultado<Vazio>> EsqueciSenhaAsync(EsqueciSenhaRequest request, CancellationToken cancellationToken);

    Task<Resultado<Vazio>> RedefinirSenhaAsync(RedefinirSenhaRequest request, CancellationToken cancellationToken);

    Task LogoutAsync(string? refreshToken, CancellationToken cancellationToken);
}
