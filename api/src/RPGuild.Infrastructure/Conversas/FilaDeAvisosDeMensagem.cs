using System.Threading.Channels;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Conversas;

namespace RPGuild.Infrastructure.Conversas;

/// <summary>
/// A fila fica na memória, e um laço só a atende: não grava nada no banco por mensagem (o Hangfire gravaria um job para
/// cada uma). Se a API reiniciar, os avisos dos últimos segundos se perdem; a mensagem continua como não lida.
/// </summary>
public sealed class FilaDeAvisosDeMensagem(
    IServiceScopeFactory escopos, TimeProvider relogio, ILogger<FilaDeAvisosDeMensagem> logger)
    : BackgroundService, IFilaDeAvisosDeMensagem
{
    private const int Capacidade = 1000;

    private readonly Channel<Item> _fila = Channel.CreateBounded<Item>(
        new BoundedChannelOptions(Capacidade) { FullMode = BoundedChannelFullMode.DropOldest, SingleReader = true });

    private sealed record Item(Guid ConversaId, Guid MensagemId, DateTimeOffset Quando);

    public void Enfileirar(Guid conversaId, Guid mensagemId) =>
        _fila.Writer.TryWrite(new Item(conversaId, mensagemId, relogio.GetUtcNow() + AvisosDeMensagem.Espera));

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var item in _fila.Reader.ReadAllAsync(stoppingToken))
        {
            var falta = item.Quando - relogio.GetUtcNow();
            if (falta > TimeSpan.Zero)
            {
                await Task.Delay(falta, relogio, stoppingToken);
            }

            try
            {
                await using var escopo = escopos.CreateAsyncScope();
                await escopo.ServiceProvider.GetRequiredService<AvisosDeMensagem>()
                    .AvisarAsync(item.ConversaId, item.MensagemId, stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogWarning(ex, "Falha ao avisar de uma mensagem nova");
            }
        }
    }
}
