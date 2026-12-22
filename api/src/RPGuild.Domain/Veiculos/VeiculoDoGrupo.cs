namespace RPGuild.Domain.Veiculos;

/// <summary>
/// Um Veículo de Grupo da campanha de Fabula Ultima (Atlas Techno Fantasy, p. 66–69): um construto de patente soldado que
/// pertence à campanha. A ficha dele (<see cref="Dados"/>) segue o modelo de NPC simplificado do front; o estado da batalha
/// em escala veicular (<see cref="Batalha"/>) guarda o modo veículo, a tripulação e os números de agora.
/// </summary>
public sealed class VeiculoDoGrupo
{
    public const int NomeTamanhoMaximo = 80;
    public const int DadosTamanhoMaximo = 32 * 1024;
    public const int BatalhaTamanhoMaximo = 4 * 1024;

    /// <summary>
    /// O estado de uma batalha que não começou.
    /// </summary>
    public const string BatalhaVazia = """{"active":false,"crew":{},"hp":null,"mp":null,"statuses":{},"surrendered":false}""";

    private VeiculoDoGrupo()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    /// <summary>
    /// A ficha do veículo (JSON no formato do modelo de NPC do front).
    /// </summary>
    public string Dados { get; private set; } = "{}";

    /// <summary>
    /// O estado da batalha em escala veicular: <c>{active, crew, hp, mp, statuses, surrendered}</c>.
    /// </summary>
    public string Batalha { get; private set; } = BatalhaVazia;

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static VeiculoDoGrupo Criar(Guid campanhaId, string nome, string dados, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        Nome = nome,
        Dados = dados,
        Batalha = BatalhaVazia,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    public void Editar(string nome, string dados, DateTimeOffset agora)
    {
        Nome = nome;
        Dados = dados;
        UpdatedAt = agora;
    }

    public void MudarDados(string dados, DateTimeOffset agora)
    {
        Dados = dados;
        UpdatedAt = agora;
    }

    public void MudarBatalha(string batalha, DateTimeOffset agora)
    {
        Batalha = batalha;
        UpdatedAt = agora;
    }
}
