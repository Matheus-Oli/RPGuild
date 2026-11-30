namespace RPGuild.Domain.Sessoes;

public enum TipoDeLembrete
{
    /// <summary>24 horas antes do início.</summary>
    Antes24h,

    /// <summary>1 hora antes do início.</summary>
    Antes1h,
}

/// <summary>
/// Lembrete de uma sessão, agendado num job. A linha é o que vale: o job só envia se ela ainda existe, não foi enviada e
/// o horário dela ainda bate com o da sessão. Enviada, fica como histórico.
/// </summary>
public sealed class LembreteDeSessao
{
    private LembreteDeSessao()
    {
    }

    public Guid Id { get; private set; }

    public Guid SessionId { get; private set; }

    public TipoDeLembrete Tipo { get; private set; }

    /// <summary>
    /// O job que vai enviar (null só enquanto o job não foi criado).
    /// </summary>
    public string? JobId { get; private set; }

    public DateTimeOffset EnviarEm { get; private set; }

    public DateTimeOffset? EnviadoEm { get; private set; }

    public static TimeSpan Antecedencia(TipoDeLembrete tipo) => tipo switch
    {
        TipoDeLembrete.Antes24h => TimeSpan.FromHours(24),
        TipoDeLembrete.Antes1h => TimeSpan.FromHours(1),
        _ => throw new ArgumentOutOfRangeException(nameof(tipo), tipo, null),
    };

    /// <summary>
    /// Quando o lembrete do tipo sai para uma sessão que começa em <paramref name="inicio"/>.
    /// </summary>
    public static DateTimeOffset Quando(DateTimeOffset inicio, TipoDeLembrete tipo) => inicio - Antecedencia(tipo);

    public static LembreteDeSessao Criar(Guid sessaoId, TipoDeLembrete tipo, DateTimeOffset enviarEm, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        SessionId = sessaoId,
        Tipo = tipo,
        EnviarEm = enviarEm,
    };

    public void Agendado(string jobId) => JobId = jobId;
}
