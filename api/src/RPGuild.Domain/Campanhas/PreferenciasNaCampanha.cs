namespace RPGuild.Domain.Campanhas;

/// <summary>
/// O que cada pessoa (mestre ou jogador) escolhe só para si numa campanha. Sem linha, valem os padrões.
/// </summary>
public sealed class PreferenciasNaCampanha
{
    private PreferenciasNaCampanha()
    {
    }

    public Guid UserId { get; private set; }

    public Guid CampaignId { get; private set; }

    /// <summary>
    /// Usa o visual do sistema da campanha (ex.: o dossiê do Call of Cthulhu). Ligado por padrão.
    /// </summary>
    public bool UsarTemaDoSistema { get; private set; } = true;

    public DateTimeOffset UpdatedAt { get; private set; }
}
