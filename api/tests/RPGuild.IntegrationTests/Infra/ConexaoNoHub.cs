using System.Collections.Concurrent;
using System.Text.Json;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;

namespace RPGuild.IntegrationTests.Infra;

/// <summary>
/// Conexão num hub (notificações ou campanha) pelo TestServer, guardando os eventos recebidos.
/// Transporte LongPolling (o handler do TestServer atende HTTP), com o token na query "access_token",
/// como o navegador faz no WebSocket; o cliente não manda header Authorization.
/// </summary>
public sealed class ConexaoNoHub : IAsyncDisposable
{
    public const string Rota = "/hubs/notifications";

    public const string RotaDaCampanha = "/hubs/campaign";

    // Os eventos que cada hub empurra: a conexão escuta todos os do hub em que entrou.
    private static readonly Dictionary<string, string[]> EventosDoHub = new()
    {
        [Rota] = ["NotificationCreated", "UnreadCount", "NotificationRead", "NotificationsReadAll", "NotificationDeleted",
            "ConversationMessage", "ConversationMessageChanged", "ConversationMessageDeleted", "ConversationRead", "ConversationChanged", "ConversationTyping", "CallChanged", "CallSignal", "CallEnded",
            "AccountBlocked", "AnnouncementsChanged"],
        [RotaDaCampanha] = ["MemberChanged", "CampaignUpdated", "CampaignDeleted", "InvitesChanged", "MusicChanged", "MindMapChanged", "MindMapCursorMoved", "MindMapPresenceChanged", "DocumentChanged"],
    };

    private static readonly TimeSpan EsperaPadrao = TimeSpan.FromSeconds(5);

    private readonly HubConnection _conexao;
    private readonly ConcurrentQueue<EventoRecebido> _recebidos = new();
    private readonly SemaphoreSlim _chegou = new(0);

    private ConexaoNoHub(HubConnection conexao, string rota)
    {
        _conexao = conexao;
        foreach (var evento in EventosDoHub[rota])
        {
            _conexao.On<JsonElement>(evento, payload =>
            {
                _recebidos.Enqueue(new EventoRecebido(evento, payload));
                _chegou.Release();
            });
        }
    }

    public IReadOnlyCollection<EventoRecebido> Recebidos => _recebidos;

    /// <summary>
    /// Abre a conexão no hub da rota (o de notificações, se não disser). Sem token (null), a conexão vai sem credencial.
    /// Lança se o hub recusar.
    /// </summary>
    public static async Task<ConexaoNoHub> AbrirAsync(RPGuildApiFactory factory, string? accessToken, string rota = Rota)
    {
        var url = $"https://localhost{rota}" + (accessToken is null ? string.Empty : $"?access_token={Uri.EscapeDataString(accessToken)}");
        var servidor = factory.Server;

        var conexao = new HubConnectionBuilder()
            .WithUrl(url, options =>
            {
                options.Transports = HttpTransportType.LongPolling;
                options.HttpMessageHandlerFactory = _ => servidor.CreateHandler();
            })
            .Build();

        var noHub = new ConexaoNoHub(conexao, rota);
        try
        {
            await conexao.StartAsync();
        }
        catch
        {
            await noHub.DisposeAsync();
            throw;
        }

        return noHub;
    }

    /// <summary>
    /// Espera o primeiro evento com este nome (e que passe no filtro) chegar, até o timeout. Falha o teste se não chegar.
    /// </summary>
    public async Task<JsonElement> EsperarAsync(string evento, Func<JsonElement, bool>? filtro = null, TimeSpan? timeout = null)
    {
        var limite = DateTimeOffset.UtcNow + (timeout ?? EsperaPadrao);
        while (true)
        {
            var encontrado = _recebidos.FirstOrDefault(r => r.Evento == evento && (filtro?.Invoke(r.Payload) ?? true));
            if (encontrado is not null)
            {
                return encontrado.Payload;
            }

            var resta = limite - DateTimeOffset.UtcNow;
            if (resta <= TimeSpan.Zero || !await _chegou.WaitAsync(resta))
            {
                throw new ShouldAssertException(
                    $"O evento {evento} não chegou. Recebidos: {string.Join(", ", _recebidos.Select(r => r.Evento))}.");
            }
        }
    }

    /// <summary>
    /// Espera o servidor fechar a conexão.
    /// </summary>
    public async Task EsperarFecharAsync()
    {
        var limite = DateTimeOffset.UtcNow + EsperaPadrao;
        while (_conexao.State != HubConnectionState.Disconnected)
        {
            DateTimeOffset.UtcNow.ShouldBeLessThan(limite, "A conexão continuou aberta.");
            await Task.Delay(50);
        }
    }

    /// <summary>
    /// Confere que nenhum evento com este nome chegou dentro da janela (curta: é o tempo de dar chance de chegar).
    /// </summary>
    public async Task NaoRecebeAsync(string evento, TimeSpan? janela = null)
    {
        var limite = DateTimeOffset.UtcNow + (janela ?? TimeSpan.FromMilliseconds(500));
        for (var resta = limite - DateTimeOffset.UtcNow; resta > TimeSpan.Zero; resta = limite - DateTimeOffset.UtcNow)
        {
            await _chegou.WaitAsync(resta);
        }

        _recebidos.ShouldNotContain(r => r.Evento == evento, $"O evento {evento} não devia ter chegado.");
    }

    /// <summary>
    /// Chama o JoinCampaign do hub de campanha. Lança HubException se o hub recusar.
    /// </summary>
    public Task EntrarNaCampanhaAsync(Guid campanhaId) => _conexao.InvokeAsync("JoinCampaign", campanhaId);

    /// <summary>
    /// Chama o LeaveCampaign do hub de campanha.
    /// </summary>
    public Task SairDaCampanhaAsync(Guid campanhaId) => _conexao.InvokeAsync("LeaveCampaign", campanhaId);

    /// <summary>
    /// Chama o MoveMindMapCursor do hub de campanha.
    /// </summary>
    public Task MoverPonteiroAsync(Guid campanhaId, Guid mapaId, double x, double y) =>
        _conexao.InvokeAsync("MoveMindMapCursor", campanhaId, mapaId, x, y);

    /// <summary>
    /// Chama o OpenMindMap do hub de campanha.
    /// </summary>
    public Task AbrirMapaMentalAsync(Guid campanhaId, Guid mapaId) => _conexao.InvokeAsync("OpenMindMap", campanhaId, mapaId);

    /// <summary>
    /// Chama o CloseMindMap do hub de campanha.
    /// </summary>
    public Task FecharMapaMentalAsync() => _conexao.InvokeAsync("CloseMindMap");

    /// <summary>
    /// Chama o Typing do hub de notificações.
    /// </summary>
    public Task DigitarAsync(Guid conversaId) => _conexao.InvokeAsync("Typing", conversaId);

    /// <summary>
    /// Chama o JoinCall do hub de notificações e devolve a resposta dele.
    /// </summary>
    public Task<JsonElement> EntrarNaChamadaAsync(Guid campanhaId, string peerId, bool mudo = false, bool voltando = false) =>
        _conexao.InvokeAsync<JsonElement>("JoinCall", campanhaId, peerId, mudo, false, voltando);

    /// <summary>
    /// Chama o LeaveCall do hub de notificações.
    /// </summary>
    public Task SairDaChamadaAsync() => _conexao.InvokeAsync("LeaveCall");

    /// <summary>
    /// Chama o SetCallMuted do hub de notificações.
    /// </summary>
    public Task MudarMudoAsync(bool mudo, bool semSom = false) => _conexao.InvokeAsync("SetCallMuted", mudo, semSom);

    /// <summary>
    /// Chama o SignalCall do hub de notificações.
    /// </summary>
    public Task SinalizarAsync(string paraPeerId, string dados) => _conexao.InvokeAsync("SignalCall", paraPeerId, dados);

    /// <summary>
    /// Esquece os eventos já recebidos, para o próximo passo do teste só enxergar os novos.
    /// </summary>
    public void Esquecer() => _recebidos.Clear();

    public async ValueTask DisposeAsync()
    {
        await _conexao.DisposeAsync();
        _chegou.Dispose();
    }
}

public sealed record EventoRecebido(string Evento, JsonElement Payload);
