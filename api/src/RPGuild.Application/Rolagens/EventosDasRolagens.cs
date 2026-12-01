using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Porta para empurrar o RollCreated no hub de campanha (SignalR, na Api). Use pelo <see cref="EventosDasRolagens"/>,
/// que só chama depois de gravar e não deixa uma falha quebrar a requisição.
/// </summary>
public interface IRolagemTempoReal
{
    /// <summary>
    /// Para quem rolou (todas as conexões dele) e o grupo do mestre da campanha, sempre com os valores.
    /// </summary>
    Task ParaOAutorEOMestreAsync(Guid campanhaId, Guid autorId, Guid mestreId, RolagemResponse rolagem, CancellationToken cancellationToken);
}

/// <summary>
/// Ponto único de emissão do RollCreated. Chame só depois de gravar no banco. Uma falha ao empurrar é registrada e não
/// quebra a requisição.
/// </summary>
public sealed class EventosDasRolagens(IRolagemTempoReal tempoReal, ILogger<EventosDasRolagens> logger)
{
    /// <param name="completa">A rolagem com os valores: quem rolou e o mestre sempre veem tudo.</param>
    public async Task RolagemCriadaAsync(Guid campanhaId, Guid autorId, Guid mestreId, RolagemResponse completa, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.ParaOAutorEOMestreAsync(campanhaId, autorId, mestreId, completa, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o RollCreated em tempo real");
        }

        // TODO(rolagens-r2): RollCreated para quem está com a bandeja aberta (mascarado para os jogadores na oculta).
    }
}
