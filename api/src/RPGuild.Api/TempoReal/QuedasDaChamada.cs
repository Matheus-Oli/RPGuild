using RPGuild.Application.Voz;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Espera quem perdeu a conexão no meio da chamada de voz. A troca do access token derruba e refaz a conexão do sininho de
/// tempos em tempos, e a voz não passa por ela: a pessoa só sai da chamada se não voltar na tolerância.
/// </summary>
public sealed class QuedasDaChamada(
    IServiceScopeFactory escopos, TimeProvider relogio, IHostApplicationLifetime vida, ILogger<QuedasDaChamada> logger)
{
    private static readonly TimeSpan Folga = TimeSpan.FromSeconds(1);

    public void Esperar(Guid campanhaId, string peerId) => _ = EsperarAsync(campanhaId, peerId);

    private async Task EsperarAsync(Guid campanhaId, string peerId)
    {
        try
        {
            await Task.Delay(SalasDeVoz.Tolerancia + Folga, relogio, vida.ApplicationStopping);
            await using var escopo = escopos.CreateAsyncScope();
            await escopo.ServiceProvider.GetRequiredService<ChamadaService>().TirarSeNaoVoltouAsync(campanhaId, peerId, CancellationToken.None);
        }
        catch (OperationCanceledException)
        {
            // A API está desligando.
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao tirar da chamada de voz quem perdeu a conexão");
        }
    }
}
