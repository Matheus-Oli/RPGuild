using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.IdentityModel.JsonWebTokens;
using RPGuild.Api.Http;
using RPGuild.Application.Conversas;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// O que é da pessoa, em tempo real (/hubs/notifications): o sininho e as conversas privadas. O hub empurra eventos para o
/// usuário; o cliente só chama o <see cref="Typing"/>.
/// </summary>
[Authorize]
public sealed class NotificationHub(ConversaService conversas) : Hub
{
    public const string Rota = "/hubs/notifications";

    /// <summary>
    /// Nomes dos eventos que o front escuta (os mesmos do documento do projeto).
    /// </summary>
    public static class Eventos
    {
        public const string NotificationCreated = nameof(NotificationCreated);
        public const string UnreadCount = nameof(UnreadCount);
        public const string NotificationRead = nameof(NotificationRead);
        public const string NotificationsReadAll = nameof(NotificationsReadAll);
        public const string NotificationDeleted = nameof(NotificationDeleted);
        public const string ConversationMessage = nameof(ConversationMessage);
        public const string ConversationMessageDeleted = nameof(ConversationMessageDeleted);
        public const string ConversationRead = nameof(ConversationRead);
        public const string ConversationChanged = nameof(ConversationChanged);
        public const string ConversationTyping = nameof(ConversationTyping);
    }

    private const string UltimoDigitando = nameof(UltimoDigitando);

    /// <summary>
    /// A pessoa está escrevendo nesta conversa. O front avisa a cada poucos segundos; mais que um por segundo é ignorado,
    /// para não ir ao banco a cada tecla.
    /// </summary>
    public async Task Typing(Guid conversaId)
    {
        var agora = Environment.TickCount64;
        if (Context.Items.TryGetValue(UltimoDigitando, out var ultimo) && agora - (long)ultimo! < 1000)
        {
            return;
        }

        Context.Items[UltimoDigitando] = agora;
        await conversas.DigitandoAsync(Context.User!.Id(), conversaId, Context.ConnectionAborted);
    }
}

/// <summary>
/// O usuário de cada conexão é o "sub" do access token: <c>Clients.User(userId)</c> chega em todas as abas e aparelhos dele.
/// </summary>
public sealed class UsuarioPeloSub : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext connection) => connection.User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
}
