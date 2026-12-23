namespace RPGuild.Domain.Notificacoes;

/// <summary>
/// Um navegador (ou o site instalado no celular) em que a pessoa ligou os avisos: para onde mandar e as chaves que cifram
/// o conteúdo, para só aquele aparelho conseguir ler.
/// </summary>
public sealed class AssinaturaDePush
{
    public const int EnderecoTamanhoMaximo = 1000;

    private AssinaturaDePush()
    {
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    /// <summary>O endereço no serviço de push do navegador (Google, Apple, Mozilla ou Microsoft). Único.</summary>
    public string Endereco { get; private set; } = string.Empty;

    /// <summary>A chave pública do aparelho, em base64url.</summary>
    public string ChaveP256dh { get; private set; } = string.Empty;

    /// <summary>O segredo de autenticação do aparelho, em base64url.</summary>
    public string ChaveAuth { get; private set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; private set; }

    public static AssinaturaDePush Criar(Guid userId, string endereco, string p256dh, string auth, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        UserId = userId,
        Endereco = endereco,
        ChaveP256dh = p256dh,
        ChaveAuth = auth,
        CreatedAt = agora,
    };
}
