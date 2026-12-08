namespace RPGuild.Domain.Mapas;

/// <summary>
/// O mapa da campanha (um por campanha, opcional). Desligado, a seção some para todos, mas a imagem e os alfinetes
/// ficam guardados.
/// </summary>
public sealed class MapaDaCampanha
{
    private MapaDaCampanha()
    {
    }

    /// <summary>
    /// A chave é a própria campanha.
    /// </summary>
    public Guid CampaignId { get; private set; }

    public bool Ligado { get; private set; }

    public string? ImagemPath { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public bool TemImagem => ImagemPath is not null;

    public static MapaDaCampanha Criar(Guid campanhaId, DateTimeOffset agora) => new()
    {
        CampaignId = campanhaId,
        Ligado = false,
        ImagemPath = null,
        UpdatedAt = agora,
    };

    /// <summary>
    /// Liga ou desliga e troca a imagem. Devolve se a imagem mudou (quem chama apaga os alfinetes e a imagem antiga).
    /// O updated_at só anda se algo mudou.
    /// </summary>
    public bool Mudar(bool ligado, string? imagemPath, DateTimeOffset agora)
    {
        var imagemMudou = imagemPath != ImagemPath;
        if (!imagemMudou && ligado == Ligado)
        {
            return false;
        }

        Ligado = ligado;
        ImagemPath = imagemPath;
        UpdatedAt = agora;
        return imagemMudou;
    }
}
