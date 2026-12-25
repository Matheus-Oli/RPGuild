namespace RPGuild.Domain.Moderacao;

public static class TiposDeAcaoDoAdministrador
{
    public const string DenunciaIgnorada = "report_ignored";
    public const string AutorAdvertido = "author_warned";
    public const string CriacaoForaDoAr = "item_removed";
    public const string ContestacaoAceita = "appeal_accepted";
    public const string ContestacaoRecusada = "appeal_denied";
}

/// <summary>
/// Uma linha do histórico da Administração. Guarda os nomes da hora: não muda se a criação ou a conta mudarem ou sumirem.
/// </summary>
public sealed class AcaoDoAdministrador
{
    public const int AlvoTamanhoMaximo = 200;

    private AcaoDoAdministrador()
    {
    }

    public Guid Id { get; private set; }

    /// <summary>
    /// Null: a conta do administrador não existe mais.
    /// </summary>
    public Guid? AdminId { get; private set; }

    public string Tipo { get; private set; } = string.Empty;

    /// <summary>
    /// O nome do que sofreu a ação (a criação).
    /// </summary>
    public string Alvo { get; private set; } = string.Empty;

    /// <summary>
    /// O nick do dono do alvo, ou null se a conta já não existia.
    /// </summary>
    public string? AlvoNick { get; private set; }

    public string? Motivo { get; private set; }

    public string? Comentario { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static AcaoDoAdministrador Criar(
        Guid adminId, string tipo, string alvo, string? alvoNick, string? motivo, string? comentario, DateTimeOffset agora) => new()
        {
            Id = Guid.CreateVersion7(agora),
            AdminId = adminId,
            Tipo = tipo,
            Alvo = alvo,
            AlvoNick = alvoNick,
            Motivo = motivo,
            Comentario = comentario,
            CreatedAt = agora,
        };
}
