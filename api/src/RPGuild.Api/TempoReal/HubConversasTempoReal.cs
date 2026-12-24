using Microsoft.AspNetCore.SignalR;
using RPGuild.Application.Conversas;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Empurra os eventos das conversas pelo <see cref="NotificationHub"/> (a conexão que o site já mantém aberta), só para
/// os usuários da lista.
/// </summary>
public sealed class HubConversasTempoReal(IHubContext<NotificationHub> hub) : IConversasTempoReal
{
    public Task MensagemAsync(IReadOnlyCollection<Guid> para, MensagemNaConversaEvento evento, CancellationToken cancellationToken) =>
        Usuarios(para).SendAsync(NotificationHub.Eventos.ConversationMessage, evento, cancellationToken);

    public Task MensagemMudouAsync(IReadOnlyCollection<Guid> para, MensagemNaConversaEvento evento, CancellationToken cancellationToken) =>
        Usuarios(para).SendAsync(NotificationHub.Eventos.ConversationMessageChanged, evento, cancellationToken);

    public Task MensagemApagadaAsync(IReadOnlyCollection<Guid> para, MensagemApagadaEvento evento, CancellationToken cancellationToken) =>
        Usuarios(para).SendAsync(NotificationHub.Eventos.ConversationMessageDeleted, evento, cancellationToken);

    public Task LidaAsync(IReadOnlyCollection<Guid> para, ConversaLidaEvento evento, CancellationToken cancellationToken) =>
        Usuarios(para).SendAsync(NotificationHub.Eventos.ConversationRead, evento, cancellationToken);

    public Task MudouAsync(IReadOnlyCollection<Guid> para, ConversaMudouEvento evento, CancellationToken cancellationToken) =>
        Usuarios(para).SendAsync(NotificationHub.Eventos.ConversationChanged, evento, cancellationToken);

    public Task DigitandoAsync(IReadOnlyCollection<Guid> para, DigitandoEvento evento, CancellationToken cancellationToken) =>
        Usuarios(para).SendAsync(NotificationHub.Eventos.ConversationTyping, evento, cancellationToken);

    private IClientProxy Usuarios(IReadOnlyCollection<Guid> ids) => hub.Clients.Users([.. ids.Select(id => id.ToString())]);
}
