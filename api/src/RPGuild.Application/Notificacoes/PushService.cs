using System.Buffers.Text;
using System.Text.Json.Serialization;
using FluentValidation;
using RPGuild.Domain.Notificacoes;

namespace RPGuild.Application.Notificacoes;

/// <param name="ChavePublica">A chave (VAPID) com que o navegador cria a assinatura.</param>
public sealed record ChaveDoPushResponse([property: JsonPropertyName("publicKey")] string ChavePublica);

/// <summary>O que o <c>PushSubscription</c> do navegador devolve.</summary>
public sealed record LigarPushRequest(
    [property: JsonPropertyName("endpoint")] string Endereco,
    [property: JsonPropertyName("p256dh")] string P256dh,
    [property: JsonPropertyName("auth")] string Auth);

public sealed record DesligarPushRequest([property: JsonPropertyName("endpoint")] string Endereco);

public sealed class LigarPushRequestValidator : AbstractValidator<LigarPushRequest>
{
    // A API faz um POST nesse endereço, que vem do cliente: só os serviços de push dos navegadores são aceitos.
    private static readonly string[] Servicos =
    [
        "fcm.googleapis.com",
        "updates.push.services.mozilla.com",
        ".push.apple.com",
        ".notify.windows.com",
    ];

    public LigarPushRequestValidator()
    {
        RuleFor(r => r.Endereco).Must(EhDeUmServicoDePush).WithMessage("Este navegador usa um serviço de avisos que não conhecemos.");
        // Ponto P-256 sem compressão (65 bytes) e segredo de 16 bytes.
        RuleFor(r => r.P256dh).Must(chave => TemOTamanho(chave, 65)).WithMessage("Chave inválida.");
        RuleFor(r => r.Auth).Must(chave => TemOTamanho(chave, 16)).WithMessage("Chave inválida.");
    }

    private static bool EhDeUmServicoDePush(string? endereco) =>
        endereco is { Length: <= AssinaturaDePush.EnderecoTamanhoMaximo }
        && Uri.TryCreate(endereco, UriKind.Absolute, out var uri)
        && uri.Scheme == Uri.UriSchemeHttps
        && uri.IsDefaultPort
        && uri.UserInfo.Length == 0
        && Servicos.Any(s => s[0] == '.' ? uri.Host.EndsWith(s, StringComparison.Ordinal) : uri.Host == s);

    private static bool TemOTamanho(string? chave, int bytes) =>
        chave is { Length: <= 100 } && Base64Url.IsValid(chave, out var tamanho) && tamanho == bytes;
}

/// <summary>
/// Liga e desliga os avisos num aparelho da pessoa (/api/push).
/// </summary>
public sealed class PushService(IAssinaturaDePushRepository assinaturas, TimeProvider relogio)
{
    /// <summary>Ao ligar em mais um, o mais antigo sai.</summary>
    public const int MaximoPorPessoa = 10;

    /// <summary>
    /// Idempotente. O mesmo navegador é de uma pessoa só: se outra tinha ligado os avisos nele, passa a valer esta.
    /// </summary>
    public Task LigarAsync(Guid userId, LigarPushRequest request, CancellationToken cancellationToken) =>
        assinaturas.GuardarAsync(
            AssinaturaDePush.Criar(userId, request.Endereco, request.P256dh, request.Auth, relogio.GetUtcNow()),
            MaximoPorPessoa,
            cancellationToken);

    public Task DesligarAsync(Guid userId, DesligarPushRequest request, CancellationToken cancellationToken) =>
        assinaturas.ApagarDoUsuarioAsync(userId, request.Endereco ?? string.Empty, cancellationToken);
}
