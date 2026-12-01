using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Porta para empurrar o RollCreated no hub de campanha (SignalR, na Api). Use pelo <see cref="EventosDasRolagens"/>,
/// que só chama depois de gravar e não deixa uma falha quebrar a requisição.
/// </summary>
public interface IRolagemTempoReal
{
    /// <summary>
    /// <paramref name="completa"/> para quem rolou (todas as conexões dele) e para o mestre (o grupo dele e as conexões dele
    /// com a bandeja aberta); <paramref name="paraABandeja"/> para as outras conexões com a bandeja aberta. Nenhuma conexão
    /// recebe a mesma rolagem duas vezes.
    /// </summary>
    Task RolagemCriadaAsync(
        Guid campanhaId, Guid autorId, Guid mestreId, RolagemResponse completa, RolagemResponse paraABandeja, CancellationToken cancellationToken);
}

/// <summary>
/// Ponto único de emissão do RollCreated. Chame só depois de gravar no banco. Uma falha ao empurrar é registrada e não
/// quebra a requisição.
/// </summary>
public sealed class EventosDasRolagens(IRolagemTempoReal tempoReal, ILogger<EventosDasRolagens> logger)
{
    /// <param name="completa">A rolagem com os valores: quem rolou e o mestre sempre veem tudo.</param>
    /// <param name="paraABandeja">A versão dos jogadores com a bandeja aberta (sem os valores, na oculta).</param>
    public async Task RolagemCriadaAsync(
        Guid campanhaId, Guid autorId, Guid mestreId, RolagemResponse completa, RolagemResponse paraABandeja, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.RolagemCriadaAsync(campanhaId, autorId, mestreId, completa, paraABandeja, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o RollCreated em tempo real");
        }
    }
}
