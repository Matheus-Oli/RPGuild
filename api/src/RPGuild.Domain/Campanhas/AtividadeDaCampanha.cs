namespace RPGuild.Domain.Campanhas;

/// <summary>
/// Algo público que aconteceu na mesa (sessão marcada, remarcada, cancelada...). <see cref="Dados"/> é um objeto JSON
/// com os nomes e valores de quando aconteceu (texto do JSONB); o front monta a frase a partir do tipo e dos dados.
/// </summary>
public sealed class AtividadeDaCampanha
{
    private AtividadeDaCampanha()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    /// <summary>
    /// Quem fez; null depois que a pessoa excluiu a conta (o nome e o nick continuam no snapshot, em <see cref="Dados"/>).
    /// </summary>
    public Guid? UserId { get; private set; }

    public string Tipo { get; private set; } = string.Empty;

    public string Dados { get; private set; } = "{}";

    public DateTimeOffset CreatedAt { get; private set; }

    public static AtividadeDaCampanha Criar(Guid campanhaId, Guid autorId, string tipo, string dados, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        UserId = autorId,
        Tipo = tipo,
        Dados = dados,
        CreatedAt = agora,
    };
}
