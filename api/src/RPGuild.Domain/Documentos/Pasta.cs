namespace RPGuild.Domain.Documentos;

/// <summary>
/// Pasta de documentos de um usuário numa campanha. Cada usuário tem a própria árvore, com no máximo dois níveis: a
/// pasta fica na raiz (<see cref="ParentId"/> null) ou dentro de uma pasta da raiz. Pastas e documentos do mesmo nível
/// dividem uma única sequência de <see cref="Posicao"/>.
/// </summary>
public sealed class Pasta
{
    private Pasta()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    // A FK para users é Restrict, como nas fichas: os documentos só trocam de dono ou somem pela decisão do mestre na
    // saída do jogador, nunca como efeito colateral.
    public Guid OwnerId { get; private set; }

    public Guid? ParentId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    public int Posicao { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static Pasta Criar(Guid campanhaId, Guid donoId, Guid? parentId, string nome, int posicao, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        OwnerId = donoId,
        ParentId = parentId,
        Nome = nome,
        Posicao = posicao,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    public void Renomear(string nome, DateTimeOffset agora)
    {
        Nome = nome;
        UpdatedAt = agora;
    }

    /// <summary>
    /// Vai para outra pasta-mãe (ou para a raiz, com null) na posição dada. Os níveis já foram conferidos.
    /// </summary>
    public void Mover(Guid? parentId, int posicao, DateTimeOffset agora)
    {
        ParentId = parentId;
        Posicao = posicao;
        UpdatedAt = agora;
    }
}
