namespace RPGuild.Domain.Musicas;

/// <summary>
/// O que está tocando na campanha, igual para todos. Guarda a posição num instante (<see cref="IniciadaEm"/>); cada
/// navegador calcula o ponto atual a partir dela, então ninguém precisa avisar o servidor enquanto a música anda.
/// </summary>
public sealed class TocadorDaCampanha
{
    /// <summary>
    /// Repete a mesma música.
    /// </summary>
    public const string RepetirUma = "one";

    /// <summary>
    /// Segue a lista e volta ao começo.
    /// </summary>
    public const string RepetirTodas = "all";

    private TocadorDaCampanha()
    {
    }

    public Guid CampaignId { get; private set; }

    /// <summary>
    /// Parado, sem música, seguindo a lista. (No banco, a linha nasce do mesmo jeito no primeiro uso.)
    /// </summary>
    public static TocadorDaCampanha Criar(Guid campanhaId, DateTimeOffset agora) => new()
    {
        CampaignId = campanhaId,
        IniciadaEm = agora,
    };

    public Guid? MusicaId { get; private set; }

    public bool Tocando { get; private set; }

    /// <summary>
    /// O ponto da música em <see cref="IniciadaEm"/> (tocando) ou onde ela parou (pausada).
    /// </summary>
    public int PosicaoMs { get; private set; }

    public DateTimeOffset IniciadaEm { get; private set; }

    public string Repeticao { get; private set; } = RepetirTodas;

    /// <summary>
    /// Sobe a cada mudança: diz ao "avançar" se a música que acabou ainda é a atual.
    /// </summary>
    public int Versao { get; private set; }

    /// <summary>
    /// O ponto da música agora. Repetindo uma, dá a volta; seguindo a lista, para no fim.
    /// </summary>
    public int PosicaoEm(DateTimeOffset agora, int duracaoMs)
    {
        if (!Tocando)
        {
            return Math.Min(PosicaoMs, duracaoMs);
        }

        var total = PosicaoMs + (long)Math.Max(0, (agora - IniciadaEm).TotalMilliseconds);
        return (int)(Repeticao == RepetirUma ? total % duracaoMs : Math.Min(total, duracaoMs));
    }

    public void Mudar(Guid? musicaId, bool tocando, int posicaoMs, string repeticao, DateTimeOffset agora)
    {
        MusicaId = musicaId;
        Tocando = tocando && musicaId is not null;
        PosicaoMs = musicaId is null ? 0 : posicaoMs;
        Repeticao = repeticao;
        IniciadaEm = agora;
        Versao++;
    }
}
