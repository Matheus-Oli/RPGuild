using Microsoft.AspNetCore.Identity;

namespace RPGuild.Infrastructure.Identity;

public class ApplicationUser : IdentityUser<Guid>
{
    public string Nome { get; set; } = string.Empty;

    public string Nick { get; set; } = string.Empty;

    public string NickNormalizado { get; set; } = string.Empty;

    public string? AvatarPath { get; set; }

    /// <summary>
    /// Id de um dado pronto ou um dado personalizado (ver RegrasDePreferencias); null = o padrão do front.
    /// </summary>
    public string? CorDoDado { get; set; }

    /// <summary>
    /// Um dos valores de RegrasDePreferencias.CoresDaBandeja; null = a bandeja padrão do front.
    /// </summary>
    public string? CorDaBandeja { get; set; }

    /// <summary>
    /// O último dado personalizado, para a pessoa voltar a ele depois de usar outro.
    /// </summary>
    public string? DadoPersonalizado { get; set; }

    /// <summary>
    /// Os dados personalizados guardados, na ordem em que foram criados (até RegrasDePreferencias.MaximoDeDadosSalvos).
    /// </summary>
    public string[] DadosSalvos { get; set; } = [];

    public string? Bio { get; set; }

    /// <summary>
    /// Um dos valores de RegrasDePerfil.Papeis, ou null.
    /// </summary>
    public string? CostumaJogarComo { get; set; }

    /// <summary>
    /// Slugs dos sistemas favoritos, na ordem escolhida.
    /// </summary>
    public string[] SistemasFavoritos { get; set; } = [];

    /// <summary>
    /// E-mail novo pedido em PUT /api/me/email, esperando a confirmação no próprio endereço.
    /// </summary>
    public string? EmailPendente { get; set; }

    /// <summary>
    /// Id da conta Google ligada (claim "sub" do ID token), ou null. Único: uma conta Google entra em uma conta só.
    /// </summary>
    public string? GoogleSubject { get; set; }

    /// <summary>
    /// Abre a página Administração. Só muda direto no banco (docs/deploy.md): nenhuma rota escreve aqui.
    /// </summary>
    public bool EhAdministrador { get; set; }

    /// <summary>
    /// Suspensa ou banida pela administração desde então; null = conta normal. Depois do prazo a pessoa volta a entrar sozinha.
    /// </summary>
    public DateTimeOffset? BloqueadaEm { get; set; }

    /// <summary>
    /// Fim da suspensão; null com <see cref="BloqueadaEm"/> preenchido = banida.
    /// </summary>
    public DateTimeOffset? BloqueadaAte { get; set; }

    public string? MotivoDoBloqueio { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
}
