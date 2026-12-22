namespace RPGuild.Domain.Musicas;

/// <summary>
/// Uma música que o mestre enviou para a campanha. O arquivo fica fora do banco (no disco da API), com o nome
/// <see cref="Arquivo"/>.
/// </summary>
public sealed class MusicaDaCampanha
{
    public const int NomeTamanhoMaximo = 120;
    public const int ArquivoTamanhoMaximo = 60;

    private MusicaDaCampanha()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    /// <summary>
    /// "{guid aleatório}.{ext}". É o segredo da URL do áudio: não sai do id da música.
    /// </summary>
    public string Arquivo { get; private set; } = string.Empty;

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

    public void Renomear(string nome) => Nome = nome;
}
