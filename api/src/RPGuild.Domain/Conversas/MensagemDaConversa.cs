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

    /// <summary>O grupo ganhou uma foto nova.</summary>
    public const string FotoTrocada = "group_photo_changed";

    /// <summary>O grupo ficou sem foto.</summary>
    public const string FotoTirada = "group_photo_removed";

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

/// <summary>
/// Uma rolagem, uma ficha ou um documento mandado na conversa. Ficha e documento guardam só o nome da hora do envio: o
/// conteúdo continua onde está, com as permissões de sempre. A rolagem guarda uma cópia, porque o original some em 7 dias.
/// </summary>
/// <param name="Tipo">Um dos valores de <see cref="TipoDoCartao"/>.</param>
/// <param name="ReferenciaId">O id da rolagem, da ficha ou do documento.</param>
/// <param name="Rolagem">A rolagem como saiu na API, em JSON; null nos outros.</param>
public sealed record CartaoDaMensagem(string Tipo, Guid ReferenciaId, Guid CampanhaId, string Nome, string? Rolagem = null);

public static class TipoDoCartao
{
    public const string Rolagem = "roll";
    public const string Ficha = "sheet";
    public const string Documento = "document";

    /// <summary>A votação do melhor dia: só aparece no trecho citado, porque fica na própria mensagem.</summary>
    public const string Enquete = "poll";
}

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

    /// <summary>Pode ser vazio quando há <see cref="Foto"/>, <see cref="Cartao"/> ou votação.</summary>
    public string Texto { get; private set; } = string.Empty;

    public FotoDaMensagem? Foto { get; private set; }

    public CartaoDaMensagem? Cartao { get; private set; }

    /// <summary>A mensagem citada. Some quando ela sai do banco (depois de um ano).</summary>
    public Guid? RespostaAId { get; private set; }

    /// <summary>Quem o texto menciona com @nick.</summary>
    public List<Guid> Mencionados { get; private set; } = [];

    /// <summary>As datas da votação do melhor dia, em ordem e em UTC; null nas outras mensagens.</summary>
    public List<DateTimeOffset>? DatasDaEnquete { get; private set; }

    public DateTimeOffset? EnqueteEncerradaEm { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? EditadaEm { get; private set; }

    public DateTimeOffset? FixadaEm { get; private set; }

    public DateTimeOffset? ApagadaEm { get; private set; }

    public static MensagemDaConversa Escrever(
        Guid conversaId,
        Guid autorId,
        string texto,
        DateTimeOffset agora,
        string tipo = TipoDaMensagem.Texto,
        FotoDaMensagem? foto = null,
        CartaoDaMensagem? cartao = null,
        Guid? respostaA = null,
        IEnumerable<Guid>? mencionados = null,
        IEnumerable<DateTimeOffset>? datas = null) => new()
        {
            Id = Guid.CreateVersion7(agora),
            ConversaId = conversaId,
            AutorId = autorId,
            Tipo = tipo,
            Texto = texto,
            Foto = foto,
            Cartao = cartao,
            RespostaAId = respostaA,
            Mencionados = [.. mencionados ?? []],
            DatasDaEnquete = datas is null ? null : [.. datas],
            CreatedAt = agora,
        };

    /// <summary>
    /// Troca o texto. Devolve se mudou.
    /// </summary>
    public bool Editar(string texto, IEnumerable<Guid> mencionados, DateTimeOffset agora)
    {
        if (texto == Texto)
        {
            return false;
        }

        Texto = texto;
        Mencionados = [.. mencionados];
        EditadaEm = agora;
        return true;
    }

    /// <summary>
    /// Devolve se mudou.
    /// </summary>
    public bool Fixar(bool fixada, DateTimeOffset agora)
    {
        if (fixada == (FixadaEm is not null))
        {
            return false;
        }

        FixadaEm = fixada ? agora : null;
        return true;
    }

    /// <summary>
    /// Encerra ou reabre a votação. Devolve se mudou.
    /// </summary>
    public bool EncerrarEnquete(bool encerrada, DateTimeOffset agora)
    {
        if (DatasDaEnquete is null || encerrada == (EnqueteEncerradaEm is not null))
        {
            return false;
        }

        EnqueteEncerradaEm = encerrada ? agora : null;
        return true;
    }

    /// <summary>
    /// Fica o lugar da mensagem na conversa, mas o texto, a foto, o cartão e a votação somem do banco. Devolve se mudou.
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
        Cartao = null;
        RespostaAId = null;
        Mencionados = [];
        DatasDaEnquete = null;
        EnqueteEncerradaEm = null;
        EditadaEm = null;
        FixadaEm = null;
        return true;
    }
}
