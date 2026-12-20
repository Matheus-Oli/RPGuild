namespace RPGuild.Domain.Materiais;

/// <summary>
/// Um material no estoque da campanha de Fabula Ultima (Atlas Natural Fantasy): item de uso único com valor em zenit
/// por unidade, que o mestre guarda e entrega às fichas. A quantidade pode chegar a 0 (o material fica cadastrado).
/// </summary>
public sealed class MaterialDaCampanha
{
    public const int NomeTamanhoMaximo = 80;
    public const int NotaTamanhoMaximo = 200;
    public const int ValorMaximo = 99_999_999;
    public const int QuantidadeMaxima = 999;

    private MaterialDaCampanha()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    /// <summary>
    /// Valor de uma unidade, em zenit (o livro pede de 500 a 3.000, mas a mesa decide).
    /// </summary>
    public int ValorUnitario { get; private set; }

    public int Quantidade { get; private set; }

    public string Nota { get; private set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static MaterialDaCampanha Criar(
        Guid campanhaId, string nome, int valorUnitario, int quantidade, string nota, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        Nome = nome,
        ValorUnitario = valorUnitario,
        Quantidade = quantidade,
        Nota = nota,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    public void Editar(string nome, int valorUnitario, int quantidade, string nota, DateTimeOffset agora)
    {
        Nome = nome;
        ValorUnitario = valorUnitario;
        Quantidade = quantidade;
        Nota = nota;
        UpdatedAt = agora;
    }

    public void MudarQuantidade(int quantidade, DateTimeOffset agora)
    {
        Quantidade = quantidade;
        UpdatedAt = agora;
    }
}
