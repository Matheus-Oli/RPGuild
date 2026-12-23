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

    /// <summary>
    /// Uma música sai enquanto a outra entra.
    /// </summary>
    public const string TransicaoCruzar = "cross";

    /// <summary>
    /// A que tocava some e só então a outra entra.
    /// </summary>
    public const string TransicaoSumir = "fade";

    public const string TransicaoCorte = "cut";

    public const int TransicaoPadraoMs = 2500;
    public const int TransicaoMaximaMs = 10_000;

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
    /// Como uma música dá lugar à outra: uma das constantes Transicao*. Vale para a campanha toda.
    /// </summary>
    public string Transicao { get; private set; } = TransicaoCruzar;

    /// <summary>
    /// A duração da troca inteira. No "sumir", metade para sair e metade para entrar.
    /// </summary>
    public int TransicaoMs { get; private set; } = TransicaoPadraoMs;

    /// <summary>
    /// O que toca por cima da principal, na ordem em que entrou.
    /// </summary>
    public IReadOnlyList<SomPorCima> PorCima { get; private set; } = [];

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

    public void MudarPorCima(IReadOnlyList<SomPorCima> sons)
    {
        PorCima = sons;
        Versao++;
    }

    public void MudarTransicao(string transicao, int duracaoMs)
    {
        Transicao = transicao;
        TransicaoMs = duracaoMs;
        Versao++;
    }

    /// <summary>
    /// Troca a música que toca por <paramref name="para"/>, do começo. Quando uma precisa sumir antes da outra entrar, a
    /// nova começa um pouco depois (<see cref="IniciadaEm"/> no futuro), para ninguém perder o começo dela.
    /// </summary>
    public void Trocar(MusicaDaCampanha? de, MusicaDaCampanha para, int posicaoMs, string repeticao, DateTimeOffset agora)
    {
        var espera = 0;
        if (Tocando && de is not null && UmaDeCadaVez(de, para))
        {
            espera = Math.Min(TransicaoMs / 2, de.DuracaoMs - PosicaoEm(agora, de.DuracaoMs));
        }

        Mudar(para.Id, tocando: true, posicaoMs, repeticao, agora.AddMilliseconds(espera));
    }

    /// <summary>
    /// Quanto antes do fim a próxima pode entrar: só no cruzar, e só saindo de um arquivo. Nunca mais que metade da música.
    /// </summary>
    public TimeSpan AntecedenciaDaProxima(MusicaDaCampanha atual) =>
        TimeSpan.FromMilliseconds(Transicao == TransicaoCruzar && atual.YoutubeId is null ? Math.Min(TransicaoMs, atual.DuracaoMs / 2) : 0);

    // O YouTube tem um player só na tela: com ele no meio, não dá para cruzar.
    private bool UmaDeCadaVez(MusicaDaCampanha de, MusicaDaCampanha para) =>
        Transicao == TransicaoSumir
        || (Transicao == TransicaoCruzar && (de.YoutubeId is not null || para.YoutubeId is not null));
}
