namespace RPGuild.Domain.LinksDeConvite;

/// <summary>
/// Link para compartilhar em qualquer lugar: quem abre e confirma vira amigo de quem criou (sem
/// <see cref="CampaignId"/>) ou jogador da campanha. Há no máximo um por pessoa e um por campanha: gerar outro troca o
/// código, e o antigo para de funcionar. Vale por <see cref="Validade"/>, sem limite de usos.
/// </summary>
public sealed class LinkDeConvite
{
    public const int CodigoTamanho = 12;

    public static readonly TimeSpan Validade = TimeSpan.FromDays(7);

    private LinkDeConvite()
    {
    }

    public Guid Id { get; private set; }

    /// <summary>
    /// O segredo do link: quem tem o código pode entrar.
    /// </summary>
    public string Codigo { get; private set; } = string.Empty;

    /// <summary>
    /// Quem criou: o novo amigo de quem abrir ou, no link de campanha, o mestre.
    /// </summary>
    public Guid UserId { get; private set; }

    /// <summary>
    /// Null no link de amizade.
    /// </summary>
    public Guid? CampaignId { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset ExpiresAt { get; private set; }

    public static LinkDeConvite Criar(Guid userId, Guid? campanhaId, string codigo, DateTimeOffset agora)
    {
        var link = new LinkDeConvite { Id = Guid.CreateVersion7(agora), UserId = userId, CampaignId = campanhaId };
        link.Trocar(codigo, agora);
        return link;
    }

    /// <summary>
    /// Código e validade novos: o link antigo deixa de existir.
    /// </summary>
    public void Trocar(string codigo, DateTimeOffset agora)
    {
        Codigo = codigo;
        CreatedAt = agora;
        ExpiresAt = agora + Validade;
    }

    public bool EstaValido(DateTimeOffset agora) => agora < ExpiresAt;
}
