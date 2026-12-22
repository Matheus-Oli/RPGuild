namespace RPGuild.Domain.Musicas;

/// <summary>
/// Uma música da campanha: um arquivo que o mestre enviou (fora do banco, no disco da API, com o nome
/// <see cref="Arquivo"/>) ou um vídeo do YouTube (só o id: quem toca é o player do YouTube, nada é baixado).
/// </summary>
public sealed class MusicaDaCampanha
{
    public const int NomeTamanhoMaximo = 120;
    public const int ArquivoTamanhoMaximo = 60;
    public const int YoutubeIdTamanho = 11;

    private MusicaDaCampanha()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    /// <summary>
    /// "{guid aleatório}.{ext}". É o segredo da URL do áudio: não sai do id da música. Null num vídeo do YouTube.
    /// </summary>
    public string? Arquivo { get; private set; }

    /// <summary>
    /// O id do vídeo no YouTube. Null num arquivo enviado.
    /// </summary>
    public string? YoutubeId { get; private set; }

    public long TamanhoBytes { get; private set; }

    public int DuracaoMs { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static MusicaDaCampanha Criar(
        Guid campanhaId, string nome, string arquivo, long tamanhoBytes, int duracaoMs, DateTimeOffset agora) => new()
        {
            Id = Guid.CreateVersion7(agora),
            CampaignId = campanhaId,
            Nome = nome,
            Arquivo = arquivo,
            TamanhoBytes = tamanhoBytes,
            DuracaoMs = duracaoMs,
            CreatedAt = agora,
        };

    public static MusicaDaCampanha DoYoutube(
        Guid campanhaId, string nome, string youtubeId, int duracaoMs, DateTimeOffset agora) => new()
        {
            Id = Guid.CreateVersion7(agora),
            CampaignId = campanhaId,
            Nome = nome,
            YoutubeId = youtubeId,
            DuracaoMs = duracaoMs,
            CreatedAt = agora,
        };

    public void Renomear(string nome) => Nome = nome;
}
