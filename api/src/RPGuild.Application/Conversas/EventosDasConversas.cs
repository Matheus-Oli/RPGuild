using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Conversas;

/// <summary>
/// Porta para empurrar os eventos das conversas às conexões dos participantes (SignalR, na Api).
/// </summary>
public interface IConversasTempoReal
{
    Task MensagemAsync(IReadOnlyCollection<Guid> para, MensagemNaConversaEvento evento, CancellationToken cancellationToken);

    /// <summary>
    /// A mensagem foi editada, fixada ou ganhou ou perdeu uma reação.
    /// </summary>
    Task MensagemMudouAsync(IReadOnlyCollection<Guid> para, MensagemNaConversaEvento evento, CancellationToken cancellationToken);

    Task MensagemApagadaAsync(IReadOnlyCollection<Guid> para, MensagemApagadaEvento evento, CancellationToken cancellationToken);

    Task LidaAsync(IReadOnlyCollection<Guid> para, ConversaLidaEvento evento, CancellationToken cancellationToken);

    Task MudouAsync(IReadOnlyCollection<Guid> para, ConversaMudouEvento evento, CancellationToken cancellationToken);

    Task DigitandoAsync(IReadOnlyCollection<Guid> para, DigitandoEvento evento, CancellationToken cancellationToken);
}

public sealed record MensagemNaConversaEvento([property: JsonPropertyName("conversationId")] Guid ConversaId, MensagemResponse Mensagem);

public sealed record MensagemApagadaEvento(
    [property: JsonPropertyName("conversationId")] Guid ConversaId, [property: JsonPropertyName("messageId")] Guid MensagemId);

public sealed record ConversaLidaEvento(
    [property: JsonPropertyName("conversationId")] Guid ConversaId,
    Guid UserId,
    [property: JsonPropertyName("readUntil")] DateTimeOffset LidaAte);

/// <param name="Acao">"created", "updated" ou "deleted" (também para quem saiu ou foi tirado do grupo).</param>
public sealed record ConversaMudouEvento([property: JsonPropertyName("conversationId")] Guid ConversaId, string Acao);

public sealed record DigitandoEvento([property: JsonPropertyName("conversationId")] Guid ConversaId, Guid UserId);

/// <summary>
/// Ponto único de emissão. Chame só depois de gravar, e só com os ids de quem participa. Uma falha ao empurrar é registrada (sem o
/// texto) e não quebra a requisição.
/// </summary>
public sealed class EventosDasConversas(IConversasTempoReal tempoReal, ILogger<EventosDasConversas> logger)
{
    public const string Criada = "created";
    public const string Atualizada = "updated";
    public const string Excluida = "deleted";

    // Uma pessoa por vez: cada uma vê a mensagem de um jeito (o trecho citado e o cartão).
    public Task MensagemAsync(Guid para, Guid conversaId, MensagemResponse mensagem, CancellationToken cancellationToken) =>
        EmpurrarAsync("mensagem", () => tempoReal.MensagemAsync([para], new(conversaId, mensagem), cancellationToken));

    public Task MensagemMudouAsync(Guid para, Guid conversaId, MensagemResponse mensagem, CancellationToken cancellationToken) =>
        EmpurrarAsync("mensagem mudou", () => tempoReal.MensagemMudouAsync([para], new(conversaId, mensagem), cancellationToken));

    public Task ApagadaAsync(IReadOnlyCollection<Guid> para, Guid conversaId, Guid mensagemId, CancellationToken cancellationToken) =>
        EmpurrarAsync("mensagem apagada", () => tempoReal.MensagemApagadaAsync(para, new(conversaId, mensagemId), cancellationToken));

    public Task LidaAsync(
        IReadOnlyCollection<Guid> para, Guid conversaId, Guid userId, DateTimeOffset ate, CancellationToken cancellationToken) =>
        EmpurrarAsync("conversa lida", () => tempoReal.LidaAsync(para, new(conversaId, userId, ate), cancellationToken));

    public Task MudouAsync(IReadOnlyCollection<Guid> para, Guid conversaId, string acao, CancellationToken cancellationToken) =>
        para.Count == 0
            ? Task.CompletedTask
            : EmpurrarAsync("conversa mudou", () => tempoReal.MudouAsync(para, new(conversaId, acao), cancellationToken));

    public Task DigitandoAsync(IReadOnlyCollection<Guid> para, Guid conversaId, Guid userId, CancellationToken cancellationToken) =>
        EmpurrarAsync("digitando", () => tempoReal.DigitandoAsync(para, new(conversaId, userId), cancellationToken));

    private async Task EmpurrarAsync(string evento, Func<Task> empurrar)
    {
        try
        {
            await empurrar();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o evento de {Evento} em tempo real", evento);
        }
    }
}
