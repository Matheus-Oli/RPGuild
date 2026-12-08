namespace RPGuild.Application.Contas;

/// <summary>
/// Quem a pessoa é no Google, tirado de um ID token já validado (assinatura, emissor, validade e Client ID).
/// </summary>
/// <param name="Subject">Id fixo da conta Google (claim "sub"); não muda quando o e-mail muda.</param>
/// <param name="EmitidoEm">Claim "iat": quando o Google emitiu o token.</param>
public sealed record IdentidadeDoGoogle(string Subject, string Email, bool EmailVerificado, string Nome, DateTimeOffset EmitidoEm);

/// <summary>
/// Porta para validar o ID token do Google Identity Services (Google.Apis.Auth, na Infrastructure).
/// </summary>
public interface IValidadorDoGoogle
{
    /// <summary>
    /// Se há um Client ID configurado. Sem ele, os endpoints do Google respondem 503.
    /// </summary>
    bool Habilitado { get; }

    /// <summary>
    /// A identidade do token, ou null se ele for inválido, vencido ou de outro Client ID.
    /// </summary>
    Task<IdentidadeDoGoogle?> ValidarAsync(string idToken, CancellationToken cancellationToken);
}
