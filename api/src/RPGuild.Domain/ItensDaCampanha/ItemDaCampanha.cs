namespace RPGuild.Domain.ItensDaCampanha;

/// <summary>
/// Um item que o mestre deixa disponível na campanha de D&amp;D 2024. Cada jogador põe uma cópia no próprio inventário
/// pela aba "Do mestre" quando quiser; a cópia fica independente (editar ou apagar o item aqui não mexe nas fichas).
/// </summary>
public sealed class ItemDaCampanha
{
    public const int NomeTamanhoMaximo = 80;
    public const int PayloadTamanhoMaximo = 8 * 1024;

    private ItemDaCampanha()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    /// <summary>
    /// O item no formato do inventário da ficha (JSON), sem id: o front cria um id novo a cada cópia.
    /// </summary>
    public string Payload { get; private set; } = "{}";

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static ItemDaCampanha Criar(Guid campanhaId, string nome, string payload, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        Nome = nome,
        Payload = payload,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    public void Editar(string nome, string payload, DateTimeOffset agora)
    {
        Nome = nome;
        Payload = payload;
        UpdatedAt = agora;
    }
}
