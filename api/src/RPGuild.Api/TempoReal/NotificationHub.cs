using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.IdentityModel.JsonWebTokens;
using RPGuild.Api.Http;
using RPGuild.Application.Conversas;
using RPGuild.Application.Voz;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// O que é da pessoa, em tempo real (/hubs/notifications): o sininho, as conversas privadas e a chamada de voz das
/// campanhas dela. O hub empurra eventos para o usuário; o cliente chama o <see cref="Typing"/> e os métodos da chamada,
/// que fica neste hub porque ele continua conectado ao sair da página da campanha.
/// </summary>
[Authorize]
public sealed class NotificationHub(ConversaService conversas, ChamadaService chamadas, SalasDeVoz salas, QuedasDaChamada quedas) : Hub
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
        public const string ConversationMessageChanged = nameof(ConversationMessageChanged);
        public const string ConversationMessageDeleted = nameof(ConversationMessageDeleted);
        public const string ConversationRead = nameof(ConversationRead);
        public const string ConversationChanged = nameof(ConversationChanged);
        public const string ConversationTyping = nameof(ConversationTyping);
        public const string CallChanged = nameof(CallChanged);
        public const string CallSignal = nameof(CallSignal);
        public const string CallEnded = nameof(CallEnded);
        public const string AccountBlocked = nameof(AccountBlocked);
        public const string AnnouncementsChanged = nameof(AnnouncementsChanged);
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

    /// <summary>
    /// Entra na chamada de voz da campanha por esta conexão. A pessoa sai da chamada em que estava por outra aba.
    /// </summary>
    /// <param name="peerId">Criado pelo navegador a cada entrada, e o mesmo ao reconectar.</param>
    /// <param name="voltando">Reconectou no meio da chamada: não avisa o grupo de novo.</param>
    public Task<EntradaNaChamadaResponse> JoinCall(Guid campanhaId, string? peerId, bool mudo, bool semSom, bool voltando) =>
        // Sem o ConnectionAborted: cancelada no meio, a entrada ficaria sem o aviso aos outros. Se a conexão cair, a
        // tolerância tira a pessoa.
        chamadas.EntrarAsync(Context.User!.Id(), campanhaId, peerId, mudo, semSom, voltando, Context.ConnectionId, CancellationToken.None);

    /// <summary>
    /// Sem erro se esta conexão não estava em nenhuma chamada.
    /// </summary>
    public Task LeaveCall() => chamadas.SairAsync(Context.ConnectionId, CancellationToken.None);

    /// <param name="mudo">Desligou o microfone.</param>
    /// <param name="semSom">Desligou o fone.</param>
    public Task SetCallMuted(bool mudo, bool semSom) =>
        chamadas.MudarMudoAsync(Context.ConnectionId, mudo, semSom, CancellationToken.None);

    /// <summary>
    /// Leva um recado a outra pessoa da mesma chamada, para os dois navegadores se conectarem. Se ela não está mais lá, o
    /// recado se perde, e o front tenta de novo.
    /// </summary>
    public Task SignalCall(string? paraPeerId, string? dados) =>
        chamadas.SinalizarAsync(Context.ConnectionId, paraPeerId, dados, Context.ConnectionAborted);

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (salas.Caiu(Context.ConnectionId) is var (campanhaId, peerId))
        {
            quedas.Esperar(campanhaId, peerId);
        }

        await base.OnDisconnectedAsync(exception);
    }
}

/// <summary>
/// O usuário de cada conexão é o "sub" do access token: <c>Clients.User(userId)</c> chega em todas as abas e aparelhos dele.
/// </summary>
public sealed class UsuarioPeloSub : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext connection) => connection.User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
}
