namespace RPGuild.Domain.MapasMentais;

/// <summary>
/// Um mapa mental compartilhado da campanha. Todos da mesa editam; travado, só o mestre. O conteúdo é um JSON com os nós
/// (ligados ao pai pelo id) e as ligações soltas entre eles; a versão sobe a cada mudança do conteúdo.
/// </summary>
public sealed class MapaMental
{
    public const int NomeTamanhoMaximo = 80;

    private MapaMental()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    public bool Travado { get; private set; }

    public string Conteudo { get; private set; } = "{}";

    public long Versao { get; private set; }

    /// <summary>
    /// O nome de quem fez a última mudança no conteúdo, para o histórico.
    /// </summary>
    public string? UltimoEditorNome { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static MapaMental Criar(Guid campanhaId, string nome, string conteudo, string? autorNome, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        Nome = nome,
        Conteudo = conteudo,
        Versao = 1,
        UltimoEditorNome = autorNome,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    public void Renomear(string nome, DateTimeOffset agora)
    {
        Nome = nome;
        UpdatedAt = agora;
    }

    public void Travar(bool travado) => Travado = travado;

    public void MudarConteudo(string conteudo, string? autorNome, DateTimeOffset agora)
    {
        UltimoEditorNome = autorNome;
        Conteudo = conteudo;
        Versao++;
        UpdatedAt = agora;
    }
}
