namespace RPGuild.Domain.Conversas;

public sealed class ParticipanteDaConversa
{
    private ParticipanteDaConversa()
    {
    }

    public Guid ConversaId { get; private set; }

    public Guid UserId { get; private set; }

    /// <summary>A pessoa só vê o que foi escrito daqui em diante. No chat da campanha é a criação dele: quem entra lê tudo.</summary>
    public DateTimeOffset EntrouEm { get; private set; }

    /// <summary>A data da última mensagem lida. Null: nunca abriu a conversa.</summary>
    public DateTimeOffset? LidaAte { get; private set; }

    /// <summary>A pessoa não é avisada das mensagens novas, só das que a mencionam.</summary>
    public bool Silenciada { get; private set; }

    public static ParticipanteDaConversa Entrar(Guid conversaId, Guid userId, DateTimeOffset agora) =>
        new() { ConversaId = conversaId, UserId = userId, EntrouEm = agora };

    /// <summary>
    /// No chat da campanha: vê a conversa desde o começo, mas o que já estava lá não conta como não lido.
    /// </summary>
    public static ParticipanteDaConversa EntrarNaCampanha(Conversa chat, Guid userId, DateTimeOffset agora) =>
        new() { ConversaId = chat.Id, UserId = userId, EntrouEm = chat.CreatedAt, LidaAte = agora };

    public void Silenciar(bool silenciada) => Silenciada = silenciada;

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
