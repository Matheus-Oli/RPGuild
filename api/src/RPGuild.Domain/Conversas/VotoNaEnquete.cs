namespace RPGuild.Domain.Conversas;

/// <summary>
/// Se a pessoa pode jogar numa das datas da votação do melhor dia.
/// </summary>
public sealed class VotoNaEnquete
{
    public const string Posso = "yes";
    public const string Talvez = "maybe";
    public const string NaoPosso = "no";

    private VotoNaEnquete()
    {
    }

    public Guid MensagemId { get; private set; }

    public Guid UserId { get; private set; }

    /// <summary>A posição da data em <see cref="MensagemDaConversa.DatasDaEnquete"/>.</summary>
    public int Opcao { get; private set; }

    public string Resposta { get; private set; } = Posso;

    public DateTimeOffset CreatedAt { get; private set; }

    public static bool EhValida(string? resposta) => resposta is Posso or Talvez or NaoPosso;

    public static VotoNaEnquete Votar(Guid mensagemId, Guid userId, int opcao, string resposta, DateTimeOffset agora) =>
        new() { MensagemId = mensagemId, UserId = userId, Opcao = opcao, Resposta = resposta, CreatedAt = agora };

    /// <summary>
    /// Devolve se mudou.
    /// </summary>
    public bool Trocar(string resposta)
    {
        if (resposta == Resposta)
        {
            return false;
        }

        Resposta = resposta;
        return true;
    }
}
