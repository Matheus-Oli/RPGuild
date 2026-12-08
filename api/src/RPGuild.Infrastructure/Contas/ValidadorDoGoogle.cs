using Google.Apis.Auth;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Contas;

namespace RPGuild.Infrastructure.Contas;

/// <summary>
/// Valida o ID token do Google Identity Services: assinatura (chaves públicas do Google, com cache), emissor,
/// validade e Audience = Google:ClientId.
/// </summary>
public sealed class ValidadorDoGoogle(GoogleOptions options, ILogger<ValidadorDoGoogle> logger) : IValidadorDoGoogle
{
    public bool Habilitado => !string.IsNullOrWhiteSpace(options.ClientId);

    public async Task<IdentidadeDoGoogle?> ValidarAsync(string idToken, CancellationToken cancellationToken)
    {
        GoogleJsonWebSignature.Payload payload;
        try
        {
            payload = await GoogleJsonWebSignature.ValidateAsync(
                idToken, new GoogleJsonWebSignature.ValidationSettings { Audience = [options.ClientId] });
        }
        catch (InvalidJwtException ex)
        {
            // Token adulterado, vencido ou de outro Client ID: é erro de quem chamou, não da API.
            logger.LogInformation("ID token do Google recusado: {Motivo}", ex.Message);
            return null;
        }

        if (string.IsNullOrEmpty(payload.Subject) || string.IsNullOrEmpty(payload.Email) || payload.IssuedAtTimeSeconds is not { } emitidoEm)
        {
            return null;
        }

        // Sem o escopo de perfil o Google não manda o nome: a tela do nick deixa a pessoa preencher.
        var nome = string.IsNullOrWhiteSpace(payload.Name) ? payload.Email.Split('@')[0] : payload.Name.Trim();
        return new IdentidadeDoGoogle(
            payload.Subject, payload.Email, payload.EmailVerified, nome, DateTimeOffset.FromUnixTimeSeconds(emitidoEm));
    }
}
