using System.Collections.Concurrent;
using Microsoft.AspNetCore.SignalR;
using Microsoft.IdentityModel.JsonWebTokens;
using RPGuild.Application.AvisosGerais;
using RPGuild.Application.Contas;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// As conexões abertas de cada pessoa, em todos os hubs, para fechar as de quem foi suspenso ou banido: o token só é
/// conferido quando a conexão abre.
/// </summary>
public sealed class ConexoesDasPessoas : IHubFilter
{
    private readonly ConcurrentDictionary<string, HubCallerContext> _conexoes = new();

    public async Task OnConnectedAsync(HubLifetimeContext context, Func<HubLifetimeContext, Task> next)
    {
        _conexoes[context.Context.ConnectionId] = context.Context;
        await next(context);
    }

    public async Task OnDisconnectedAsync(HubLifetimeContext context, Exception? exception, Func<HubLifetimeContext, Exception?, Task> next)
    {
        _conexoes.TryRemove(context.Context.ConnectionId, out _);
        await next(context, exception);
    }

    public void Fechar(Guid userId)
    {
        foreach (var conexao in _conexoes.Values)
        {
            if (Guid.TryParse(conexao.User?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var dona) && dona == userId)
            {
                conexao.Abort();
            }
        }
    }
}

/// <summary>
/// Manda o AccountBlocked e, um instante depois, fecha as conexões da pessoa.
/// </summary>
public sealed class HubContaTempoReal(
    IHubContext<NotificationHub> hub, ConexoesDasPessoas conexoes, ILogger<HubContaTempoReal> logger) : IContaTempoReal
{
    // O bastante para a mensagem sair antes de a conexão cair.
    private static readonly TimeSpan Espera = TimeSpan.FromSeconds(1);

    public async Task DerrubarAsync(Guid userId, ContaBloqueadaEvento evento, CancellationToken cancellationToken)
    {
        try
        {
            await hub.Clients.User(userId.ToString()).SendAsync(NotificationHub.Eventos.AccountBlocked, evento, cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Falha ao empurrar o bloqueio da conta");
        }

        _ = Task.Delay(Espera, CancellationToken.None).ContinueWith(_ => conexoes.Fechar(userId), TaskScheduler.Default);
    }
}

public sealed class HubAvisosGeraisTempoReal(IHubContext<NotificationHub> hub) : IAvisosGeraisTempoReal
{
    public Task MudaramAsync(CancellationToken cancellationToken) =>
        hub.Clients.All.SendAsync(NotificationHub.Eventos.AnnouncementsChanged, new { }, cancellationToken);
}
