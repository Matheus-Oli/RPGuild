namespace RPGuild.Domain.Materiais;

/// <summary>
/// Um pedido de fabricação de um item raro (Atlas Natural Fantasy, regra opcional): o jogador monta o esboço, escolhe os
/// materiais da ficha e quem fabrica; o mestre aprova ou recusa. Os materiais e o item ficam gravados como JSON do
/// pedido; só a aprovação mexe na ficha.
/// </summary>
public sealed class PedidoDeFabricacao
{
    public const string Pendente = "pending";
    public const string Aprovado = "approved";
    public const string Recusado = "rejected";

    private PedidoDeFabricacao()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public Guid CharacterId { get; private set; }

    /// <summary>
    /// Quem pediu (o dono da ficha).
    /// </summary>
    public Guid RequesterId { get; private set; }

    public string NomeDoItem { get; private set; } = string.Empty;

    /// <summary>
    /// Custo do esboço, em zenit.
    /// </summary>
    public int Custo { get; private set; }

    /// <summary>
    /// "npc" (artesão NPC, cobra 10%), "artifact" ou "pc" (PJ inventor ou com ofício).
    /// </summary>
    public string TipoDeArtesao { get; private set; } = string.Empty;

    public string NotaDoArtesao { get; private set; } = string.Empty;

    /// <summary>
    /// A taxa do artesão NPC, em zenit (0 nos outros).
    /// </summary>
    public int Taxa { get; private set; }

    /// <summary>
    /// Os materiais usados: lista JSON de {id, name, unitValue, quantity}.
    /// </summary>
    public string Materiais { get; private set; } = "[]";

    /// <summary>
    /// Os itens do esboço (um, ou dois numa arma mutável): lista JSON de itens do inventário.
    /// </summary>
    public string Itens { get; private set; } = "[]";

    public string Nota { get; private set; } = string.Empty;

    public string Status { get; private set; } = Pendente;

    public string NotaDaDecisao { get; private set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? DecidedAt { get; private set; }

    public static PedidoDeFabricacao Criar(
        Guid campanhaId,
        Guid fichaId,
        Guid donoId,
        string nomeDoItem,
        int custo,
        string tipoDeArtesao,
        string notaDoArtesao,
        int taxa,
        string materiais,
        string itens,
        string nota,
        DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        CharacterId = fichaId,
        RequesterId = donoId,
        NomeDoItem = nomeDoItem,
        Custo = custo,
        TipoDeArtesao = tipoDeArtesao,
        NotaDoArtesao = notaDoArtesao,
        Taxa = taxa,
        Materiais = materiais,
        Itens = itens,
        Nota = nota,
        Status = Pendente,
        CreatedAt = agora,
    };

    public bool EstaPendente => Status == Pendente;

    public void Aprovar(DateTimeOffset agora)
    {
        Status = Aprovado;
        DecidedAt = agora;
    }

    public void Recusar(string nota, DateTimeOffset agora)
    {
        Status = Recusado;
        NotaDaDecisao = nota;
        DecidedAt = agora;
    }
}
