using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using RPGuild.Application.Contas;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Contas;

/// <summary>
/// JWT HS256 com a chave do access token, mas com outro público: o Bearer da API recusa este token, e este recusa o
/// access token.
/// </summary>
public sealed class TokenDeCadastroDoGoogle(JwtOptions options, TimeProvider relogio) : ITokenDeCadastroDoGoogle
{
    public const string Publico = "rpguild-google-signup";

    private static readonly JsonWebTokenHandler Handler = new();

    public string Gerar(CadastroDoGoogle cadastro)
    {
        var agora = relogio.GetUtcNow();
        return Handler.CreateToken(new SecurityTokenDescriptor
        {
            Issuer = options.Issuer,
            Audience = Publico,
            IssuedAt = agora.UtcDateTime,
            NotBefore = agora.UtcDateTime,
            Expires = (agora + RegrasDeConta.ValidadeDoTokenDeCadastroDoGoogle).UtcDateTime,
            Claims = new Dictionary<string, object>
            {
                [JwtRegisteredClaimNames.Sub] = cadastro.Subject,
                [JwtRegisteredClaimNames.Email] = cadastro.Email,
                [JwtRegisteredClaimNames.Name] = cadastro.Nome,
            },
            SigningCredentials = new SigningCredentials(JwtTokenService.ChaveDeAssinatura(options), SecurityAlgorithms.HmacSha256),
        });
    }

    public async Task<CadastroDoGoogle?> LerAsync(string token)
    {
        var validacao = await Handler.ValidateTokenAsync(token, new TokenValidationParameters
        {
            ValidIssuer = options.Issuer,
            ValidAudience = Publico,
            IssuerSigningKey = JwtTokenService.ChaveDeAssinatura(options),
            ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
            // A validade é conferida abaixo pelo TimeProvider da API (o handler usaria o relógio do sistema).
            ValidateLifetime = false,
        });
        if (!validacao.IsValid || validacao.SecurityToken is not JsonWebToken jwt || jwt.ValidTo <= relogio.GetUtcNow().UtcDateTime)
        {
            return null;
        }

        return jwt.TryGetPayloadValue<string>(JwtRegisteredClaimNames.Sub, out var sub)
            && jwt.TryGetPayloadValue<string>(JwtRegisteredClaimNames.Email, out var email)
            && jwt.TryGetPayloadValue<string>(JwtRegisteredClaimNames.Name, out var nome)
            ? new CadastroDoGoogle(sub, email, nome)
            : null;
    }
}
