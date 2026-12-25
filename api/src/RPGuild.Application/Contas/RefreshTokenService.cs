using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using RPGuild.Application.Comum;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Contas;

namespace RPGuild.Application.Contas;

/// <param name="FamilyId">Família do token: identifica a sessão (claim "sid" do access token).</param>
public sealed record RefreshTokenEmitido(string Token, Guid UserId, Guid FamilyId, DateTimeOffset ExpiresAt);

public sealed class RefreshTokenService(
    IRefreshTokenRepository repositorio, IAssinaturaDePushRepository assinaturasDePush, TimeProvider relogio)
{
    public const int TamanhoEmBytes = 64;

    public static readonly TimeSpan Validade = TimeSpan.FromDays(14);

    public async Task<RefreshTokenEmitido> EmitirAsync(Guid userId, CancellationToken cancellationToken)
    {
        var (token, emitido) = Gerar(userId, Guid.CreateVersion7(relogio.GetUtcNow()));

        await repositorio.AdicionarAsync(token, cancellationToken);
        await repositorio.SalvarAlteracoesAsync(cancellationToken);

        return emitido;
    }

    /// <summary>
    /// De quem é o token, ou null se ele não vale mais.
    /// </summary>
    public async Task<Guid?> DonoAsync(string token, CancellationToken cancellationToken) =>
        await repositorio.BuscarPorHashAsync(CalcularHash(token), cancellationToken) is { EstaRevogado: false } atual
        && !atual.EstaExpirado(relogio.GetUtcNow())
            ? atual.UserId
            : null;

    /// <summary>
    /// Troca um refresh token por um novo da mesma família, revogando o atual.
    /// </summary>
    public async Task<Resultado<RefreshTokenEmitido>> RotacionarAsync(string token, CancellationToken cancellationToken)
    {
        var atual = await repositorio.BuscarPorHashAsync(CalcularHash(token), cancellationToken);
        var agora = relogio.GetUtcNow();
        if (atual is null || atual.EstaExpirado(agora))
        {
            return ErrosDeConta.SessaoInvalida;
        }

        if (atual.EstaRevogado)
        {
            // Reuso de token já trocado: alguém pode ter copiado o cookie. Derruba a família inteira.
            await RevogarFamiliaAsync(atual.FamilyId, agora, cancellationToken);
            return ErrosDeConta.SessaoInvalida;
        }

        var (novo, emitido) = Gerar(atual.UserId, atual.FamilyId);
        atual.Revogar(agora, novo.Id);

        await repositorio.AdicionarAsync(novo, cancellationToken);
        await repositorio.SalvarAlteracoesAsync(cancellationToken);

        return emitido;
    }

    public async Task RevogarAsync(string token, CancellationToken cancellationToken)
    {
        var atual = await repositorio.BuscarPorHashAsync(CalcularHash(token), cancellationToken);
        if (atual is null || atual.EstaRevogado)
        {
            return;
        }

        atual.Revogar(relogio.GetUtcNow());
        await repositorio.SalvarAlteracoesAsync(cancellationToken);
    }

    /// <summary>
    /// Derruba as sessões do usuário menos a atual (família = claim "sid"). Sem sessão atual, derruba todas
    /// (ex.: reset de senha ou confirmação de e-mail sem Bearer). Usado em toda troca de credencial.
    /// </summary>
    public async Task RevogarOutrasSessoesAsync(Guid userId, Guid? sessaoAtual, CancellationToken cancellationToken)
    {
        var agora = relogio.GetUtcNow();
        foreach (var token in await repositorio.ListarNaoRevogadosDoUsuarioAsync(userId, cancellationToken))
        {
            if (token.FamilyId != sessaoAtual)
            {
                token.Revogar(agora);
            }
        }

        await repositorio.SalvarAlteracoesAsync(cancellationToken);
        // Um aparelho sem sessão não pode continuar mostrando mensagens. O atual liga de novo sozinho na próxima visita.
        await assinaturasDePush.ApagarTodasDoUsuarioAsync(userId, cancellationToken);
    }

    public static string CalcularHash(string token) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private async Task RevogarFamiliaAsync(Guid familyId, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        foreach (var token in await repositorio.ListarDaFamiliaAsync(familyId, cancellationToken))
        {
            token.Revogar(agora);
        }

        await repositorio.SalvarAlteracoesAsync(cancellationToken);
    }

    private (RefreshToken Token, RefreshTokenEmitido Emitido) Gerar(Guid userId, Guid familyId)
    {
        var valor = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(TamanhoEmBytes));
        var token = RefreshToken.Criar(userId, CalcularHash(valor), familyId, relogio.GetUtcNow(), Validade);

        return (token, new RefreshTokenEmitido(valor, userId, familyId, token.ExpiresAt));
    }
}
