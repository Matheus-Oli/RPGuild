namespace RPGuild.Domain.Conversas;

/// <summary>
/// O que a mensagem é: o texto de alguém ou o registro de algo que aconteceu no grupo.
/// </summary>
public static class TipoDaMensagem
{
    public const string Texto = "text";

    /// <summary>O grupo foi criado (o texto é o nome dele).</summary>
    public const string GrupoCriado = "group_created";

    /// <summary>O grupo mudou de nome (o texto é o nome novo).</summary>
    public const string GrupoRenomeado = "group_renamed";

    /// <summary>O autor pôs alguém no grupo (o texto é o nome da pessoa).</summary>
    public const string Entrou = "member_added";

    /// <summary>O autor tirou alguém do grupo (o texto é o nome da pessoa).</summary>
    public const string Removido = "member_removed";

    /// <summary>O autor saiu do grupo.</summary>
    public const string Saiu = "member_left";
}

/// <summary>
/// A foto de uma mensagem: o path no storage e o tamanho em pixels, para a tela reservar o lugar antes de carregar.
/// </summary>
public sealed record FotoDaMensagem(string Path, int Largura, int Altura);

public sealed class MensagemDaConversa
{
    public const int TextoTamanhoMaximo = 2000;

    private MensagemDaConversa()
    {
    }

    public Guid Id { get; private set; }

    public Guid ConversaId { get; private set; }

    public Guid AutorId { get; private set; }

    /// <summary>Um dos valores de <see cref="TipoDaMensagem"/>.</summary>
    public string Tipo { get; private set; } = TipoDaMensagem.Texto;

    /// <summary>Pode ser vazio quando há <see cref="Foto"/>.</summary>
    public string Texto { get; private set; } = string.Empty;

    public FotoDaMensagem? Foto { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? ApagadaEm { get; private set; }

    public static MensagemDaConversa Escrever(
        Guid conversaId,
        Guid autorId,
        string texto,
        DateTimeOffset agora,
        string tipo = TipoDaMensagem.Texto,
        FotoDaMensagem? foto = null) => new()
        {
            Id = Guid.CreateVersion7(agora),
            ConversaId = conversaId,
            AutorId = autorId,
            Tipo = tipo,
            Texto = texto,
            Foto = foto,
            CreatedAt = agora,
        };

    /// <summary>
    /// Fica o lugar da mensagem na conversa, mas o texto e a foto somem do banco. Devolve se mudou.
    /// </summary>
    public bool Apagar(DateTimeOffset agora)
    {
        if (ApagadaEm is not null)
        {
            return false;
        }

        ApagadaEm = agora;
        Texto = string.Empty;
        Foto = null;
        return true;
    }
}
