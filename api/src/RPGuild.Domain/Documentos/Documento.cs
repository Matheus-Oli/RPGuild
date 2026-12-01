namespace RPGuild.Domain.Documentos;

public enum VisibilidadeDoDocumento
{
    Privada,
    Publica,
}

/// <summary>
/// Documento de um usuário numa campanha, na raiz (<see cref="FolderId"/> null) ou numa pasta dele. O
/// <see cref="Conteudo"/> é o JSON do TipTap ({"type":"doc",...}), guardado como texto do JSONB. Nasce privado e vazio.
/// </summary>
public sealed class Documento
{
    public const string ConteudoVazio = """{"type":"doc","content":[]}""";

    private Documento()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    // A FK para users é Restrict, como nas fichas (veja Pasta.OwnerId).
    public Guid OwnerId { get; private set; }

    public Guid? FolderId { get; private set; }

    public string Titulo { get; private set; } = string.Empty;

    public string Conteudo { get; private set; } = ConteudoVazio;

    public VisibilidadeDoDocumento Visibilidade { get; private set; }

    public int Posicao { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public bool EhPublico => Visibilidade == VisibilidadeDoDocumento.Publica;

    public static Documento Criar(Guid campanhaId, Guid donoId, Guid? folderId, string titulo, int posicao, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        OwnerId = donoId,
        FolderId = folderId,
        Titulo = titulo,
        Conteudo = ConteudoVazio,
        Visibilidade = VisibilidadeDoDocumento.Privada,
        Posicao = posicao,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    /// <summary>
    /// Grava o documento inteiro (vale a última gravação). O updated_at sempre anda.
    /// </summary>
    public void Salvar(string titulo, string conteudo, VisibilidadeDoDocumento visibilidade, DateTimeOffset agora)
    {
        Titulo = titulo;
        Conteudo = conteudo;
        Visibilidade = visibilidade;
        UpdatedAt = agora;
    }

    /// <summary>
    /// Vai para outra pasta (ou para a raiz, com null) na posição dada. A pasta já foi conferida.
    /// </summary>
    public void Mover(Guid? folderId, int posicao)
    {
        FolderId = folderId;
        Posicao = posicao;
    }
}
