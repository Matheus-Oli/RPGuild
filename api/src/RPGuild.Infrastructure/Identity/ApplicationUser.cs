using Microsoft.AspNetCore.Identity;

namespace RPGuild.Infrastructure.Identity;

public class ApplicationUser : IdentityUser<Guid>
{
    public string Nome { get; set; } = string.Empty;

    public string Nick { get; set; } = string.Empty;

    public string NickNormalizado { get; set; } = string.Empty;

    public string? AvatarPath { get; set; }

    /// <summary>
    /// Id de cor pronta ou hexadecimal #RRGGBB em minúsculas; null = o padrão do front.
    /// </summary>
    public string? CorDoDado { get; set; }

    /// <summary>
    /// Um dos valores de RegrasDePreferencias.CoresDaBandeja; null = a bandeja padrão do front.
    /// </summary>
    public string? CorDaBandeja { get; set; }

    /// <summary>
    /// E-mail novo pedido em PUT /api/me/email, esperando a confirmação no próprio endereço.
    /// </summary>
    public string? EmailPendente { get; set; }

    /// <summary>
    /// Id da conta Google ligada (claim "sub" do ID token), ou null. Único: uma conta Google entra em uma conta só.
    /// </summary>
    public string? GoogleSubject { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
}
