namespace RPGuild.Domain.Conversas;

public sealed class ParticipanteDaConversa
{
    private ParticipanteDaConversa()
    {
    }

    public Guid ConversaId { get; private set; }

    public Guid UserId { get; private set; }

    /// <summary>No grupo, a pessoa só vê o que foi escrito daqui em diante.</summary>
    public DateTimeOffset EntrouEm { get; private set; }

    /// <summary>A data da última mensagem lida. Null: nunca abriu a conversa.</summary>
    public DateTimeOffset? LidaAte { get; private set; }

    public static ParticipanteDaConversa Entrar(Guid conversaId, Guid userId, DateTimeOffset agora) =>
        new() { ConversaId = conversaId, UserId = userId, EntrouEm = agora };

    /// <summary>
    /// A leitura só anda para a frente. Devolve se mudou.
    /// </summary>
    public bool LerAte(DateTimeOffset instante)
    {
        if (LidaAte >= instante)
        {
            return false;
        }

        LidaAte = instante;
        return true;
    }
}
