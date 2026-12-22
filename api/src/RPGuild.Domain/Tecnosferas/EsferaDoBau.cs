namespace RPGuild.Domain.Tecnosferas;

/// <summary>
/// Uma tecnosfera no baú do grupo da campanha de Fabula Ultima (Atlas Techno Fantasy): uma mnemosfera ou uma hoplosfera
/// que o mestre guarda. Qualquer jogador pode pegá-la para a própria ficha e devolvê-la ao baú.
/// </summary>
public sealed class EsferaDoBau
{
    public const string Mnemosfera = "mnemosphere";
    public const string Hoplosfera = "hoplosphere";
    public const int NomeTamanhoMaximo = 80;
    public const int PayloadTamanhoMaximo = 4 * 1024;

    private EsferaDoBau()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    /// <summary>
    /// <see cref="Mnemosfera"/> ou <see cref="Hoplosfera"/>.
    /// </summary>
    public string Tipo { get; private set; } = string.Empty;

    public string Nome { get; private set; } = string.Empty;

    /// <summary>
    /// O resto da esfera, no formato da ficha (JSON): mnemosfera = <c>{classCatalog, skills, heroic, notes}</c>;
    /// hoplosfera = <c>{catalog, notes}</c>.
    /// </summary>
    public string Payload { get; private set; } = "{}";

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static EsferaDoBau Criar(Guid campanhaId, string tipo, string nome, string payload, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        Tipo = tipo,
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
