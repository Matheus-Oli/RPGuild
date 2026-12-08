namespace RPGuild.Domain.Mapas;

/// <summary>
/// O alfinete de um personagem (ficha) no mapa da campanha: no máximo um por ficha. A posição é normalizada de 0 a 1
/// em relação à imagem (0,0 no canto de cima à esquerda).
/// </summary>
public sealed class AlfineteNoMapa
{
    private AlfineteNoMapa()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public Guid CharacterId { get; private set; }

    public double X { get; private set; }

    public double Y { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static AlfineteNoMapa Criar(Guid campanhaId, Guid fichaId, double x, double y, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        CharacterId = fichaId,
        X = x,
        Y = y,
        UpdatedAt = agora,
    };

    public void Mover(double x, double y, DateTimeOffset agora)
    {
        X = x;
        Y = y;
        UpdatedAt = agora;
    }
}
