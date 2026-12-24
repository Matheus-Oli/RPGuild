using System.Threading.Channels;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Conversas;
using RPGuild.Application.Voz;

namespace RPGuild.Infrastructure.Conversas;

/// <summary>
/// Os avisos de mensagem nova e de chamada de voz aberta. A fila fica na memória, e um laço só a atende: não grava nada no
/// banco por mensagem (o Hangfire gravaria um job para cada uma). Se a API reiniciar, os avisos dos últimos segundos se
/// perdem; a mensagem continua como não lida.
/// </summary>
public sealed class FilaDeAvisosDeMensagem(
    IServiceScopeFactory escopos, TimeProvider relogio, ILogger<FilaDeAvisosDeMensagem> logger)
    : BackgroundService, IFilaDeAvisosDeMensagem, IFilaDeAvisosDaChamada
{
    private const int Capacidade = 1000;

    private readonly Channel<Item> _fila = Channel.CreateBounded<Item>(
        new BoundedChannelOptions(Capacidade) { FullMode = BoundedChannelFullMode.DropOldest, SingleReader = true });

    private sealed record Item(DateTimeOffset Quando, Func<IServiceProvider, CancellationToken, Task> Avisar);

    public void Enfileirar(Guid conversaId, Guid mensagemId) =>
        Enfileirar((servicos, ct) => servicos.GetRequiredService<AvisosDeMensagem>().AvisarAsync(conversaId, mensagemId, ct));

    public void EnfileirarChamada(Guid campanhaId, Guid quemAbriu) =>
        Enfileirar((servicos, ct) => servicos.GetRequiredService<AvisosDaChamada>().AvisarAsync(campanhaId, quemAbriu, ct));

    private void Enfileirar(Func<IServiceProvider, CancellationToken, Task> avisar) =>
        _fila.Writer.TryWrite(new Item(relogio.GetUtcNow() + AvisosDeMensagem.Espera, avisar));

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
                await item.Avisar(escopo.ServiceProvider, stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogWarning(ex, "Falha ao mandar um aviso");
            }
        }
    }
}
