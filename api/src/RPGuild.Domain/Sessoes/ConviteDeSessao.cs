namespace RPGuild.Domain.Sessoes;

public enum RespostaDaSessao
{
    Pendente,
    Vou,
    NaoVou,
    Talvez,
}

/// <summary>
/// Convite de um jogador da campanha para uma sessão. O mestre não é convidado: ele é o dono da campanha.
/// A resposta pode ser trocada quantas vezes o convidado quiser enquanto a sessão não passou.
/// </summary>
public sealed class ConviteDeSessao
{
    private ConviteDeSessao()
    {
    }

    public Guid SessionId { get; private set; }

    public Guid UserId { get; private set; }

    public RespostaDaSessao Status { get; private set; }

    public string? Motivo { get; private set; }

    public DateTimeOffset InvitedAt { get; private set; }

    public DateTimeOffset? RespondedAt { get; private set; }

    public static ConviteDeSessao Criar(Guid sessaoId, Guid userId, DateTimeOffset agora) => new()
    {
        SessionId = sessaoId,
        UserId = userId,
        Status = RespostaDaSessao.Pendente,
        InvitedAt = agora,
    };

    /// <summary>
    /// Grava a resposta e devolve se o status ou o motivo mudou (só então o responded_at anda).
    /// </summary>
    public bool Responder(RespostaDaSessao status, string? motivo, DateTimeOffset agora)
    {
        if (status == RespostaDaSessao.Pendente)
        {
            throw new ArgumentException("A resposta precisa ser vou, não vou ou talvez.", nameof(status));
        }

        if (status == Status && motivo == Motivo)
        {
            return false;
        }

        Status = status;
        Motivo = motivo;
        RespondedAt = agora;
        return true;
    }
}
