namespace RPGuild.Domain.Conversas;

/// <summary>
/// O emoji com que alguém reagiu a uma mensagem: um por pessoa em cada mensagem.
/// </summary>
public sealed class ReacaoDaMensagem
{
    public const int EmojiTamanhoMaximo = 32;

    private ReacaoDaMensagem()
    {
    }

    public Guid MensagemId { get; private set; }

    public Guid UserId { get; private set; }

    public string Emoji { get; private set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; private set; }

    public static ReacaoDaMensagem Reagir(Guid mensagemId, Guid userId, string emoji, DateTimeOffset agora) =>
        new() { MensagemId = mensagemId, UserId = userId, Emoji = emoji, CreatedAt = agora };

    /// <summary>
    /// Devolve se mudou.
    /// </summary>
    public bool Trocar(string emoji, DateTimeOffset agora)
    {
        if (emoji == Emoji)
        {
            return false;
        }

        (Emoji, CreatedAt) = (emoji, agora);
        return true;
    }
}
