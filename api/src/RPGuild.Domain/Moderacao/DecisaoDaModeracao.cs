using RPGuild.Domain.Oficina;

namespace RPGuild.Domain.Moderacao;

public static class AcoesDaDecisao
{
    public const string Ignorar = "ignore";
    public const string Advertir = "warn";
    public const string TirarDoAr = "remove";

    public static readonly IReadOnlyList<string> Todas = [Ignorar, Advertir, TirarDoAr];
}

/// <summary>
/// O que o administrador decidiu sobre as denúncias abertas de uma criação, com a cópia dela na hora (o autor pode editar ou
/// apagar depois). O autor pode contestar uma vez, menos quando a denúncia foi ignorada: aí ele nem fica sabendo.
/// </summary>
public sealed class DecisaoDaModeracao
{
    public const int ComentarioTamanhoMaximo = 1000;
    public const int ContestacaoTamanhoMaximo = 1000;

    private DecisaoDaModeracao()
    {
    }

    public Guid Id { get; private set; }

    /// <summary>
    /// Null: a criação foi apagada.
    /// </summary>
    public Guid? ItemId { get; private set; }

    /// <summary>
    /// Null: o autor apagou a conta.
    /// </summary>
    public Guid? AutorId { get; private set; }

    public int SystemId { get; private set; }

    public string Tipo { get; private set; } = string.Empty;

    public string Nome { get; private set; } = string.Empty;

    public string Payload { get; private set; } = "{}";

    /// <summary>
    /// Uma das <see cref="AcoesDaDecisao"/>.
    /// </summary>
    public string Acao { get; private set; } = string.Empty;

    /// <summary>
    /// Um dos <see cref="MotivosDaDenuncia"/>. Null quando a denúncia foi ignorada.
    /// </summary>
    public string? Motivo { get; private set; }

    /// <summary>
    /// O que o administrador escreveu para o autor. Null quando a denúncia foi ignorada.
    /// </summary>
    public string? Comentario { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public string? Contestacao { get; private set; }

    public DateTimeOffset? ContestadaEm { get; private set; }

    /// <summary>
    /// Null: sem contestação, ou ela ainda não foi respondida.
    /// </summary>
    public bool? ContestacaoAceita { get; private set; }

    public string? RespostaDaContestacao { get; private set; }

    public DateTimeOffset? RespondidaEm { get; private set; }

    public static DecisaoDaModeracao Criar(
        ItemDaOficina item, string acao, string? motivo, string? comentario, DateTimeOffset agora) => new()
        {
            Id = Guid.CreateVersion7(agora),
            ItemId = item.Id,
            AutorId = item.UserId,
            SystemId = item.SystemId,
            Tipo = item.Tipo,
            Nome = item.Nome,
            Payload = item.Payload,
            Acao = acao,
            Motivo = motivo,
            Comentario = comentario,
            CreatedAt = agora,
        };

    public void Contestar(string texto, DateTimeOffset agora)
    {
        Contestacao = texto;
        ContestadaEm = agora;
    }

    public void ResponderContestacao(bool aceita, string? resposta, DateTimeOffset agora)
    {
        ContestacaoAceita = aceita;
        RespostaDaContestacao = resposta;
        RespondidaEm = agora;
    }
}
