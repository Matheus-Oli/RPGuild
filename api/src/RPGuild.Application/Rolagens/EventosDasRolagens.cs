using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Porta para empurrar o RollCreated e o RollRevealed no hub de campanha (SignalR, na Api). Use pelo
/// <see cref="EventosDasRolagens"/>, que só chama depois de gravar e não deixa uma falha quebrar a requisição.
/// </summary>
public interface IRolagemTempoReal
{
    /// <summary>
    /// <paramref name="completa"/> para quem rolou (todas as conexões dele); <paramref name="paraOMestre"/> para o mestre
    /// (o grupo dele e as conexões dele com a bandeja aberta); <paramref name="paraABandeja"/> para as outras conexões com
    /// a bandeja aberta. Nenhuma conexão recebe a mesma rolagem duas vezes.
    /// </summary>
    Task RolagemCriadaAsync(
        Guid campanhaId,
        Guid autorId,
        Guid mestreId,
        RolagemResponse completa,
        RolagemResponse paraOMestre,
        RolagemResponse paraABandeja,
        CancellationToken cancellationToken);

    /// <summary>
    /// A rolagem revelada, com os valores, para quem rolou, para o grupo da campanha e para a bandeja. Uma conexão pode
    /// receber duas vezes: o front só troca a rolagem pelo id.
    /// </summary>
    Task RolagemReveladaAsync(Guid campanhaId, Guid autorId, RolagemResponse revelada, CancellationToken cancellationToken);

    /// <summary>
    /// A rolagem mudou depois de criada (Call of Cthulhu: Sorte gasta, ou forçada por outra). Vai para as mesmas pessoas
    /// e com as mesmas versões do RollCreated; o front troca a rolagem pelo id.
    /// </summary>
    Task RolagemAlteradaAsync(
        Guid campanhaId,
        Guid autorId,
        Guid mestreId,
        RolagemResponse completa,
        RolagemResponse paraOMestre,
        RolagemResponse paraABandeja,
        CancellationToken cancellationToken);
}

/// <summary>
/// Ponto único de emissão do RollCreated e do RollRevealed. Chame só depois de gravar no banco. Uma falha ao empurrar é
/// registrada e não quebra a requisição.
/// </summary>
public sealed class EventosDasRolagens(IRolagemTempoReal tempoReal, ILogger<EventosDasRolagens> logger)
{
    /// <param name="completa">A rolagem com os valores: quem rolou sempre vê tudo.</param>
    /// <param name="paraOMestre">A versão do mestre: a completa, menos na cega.</param>
    /// <param name="paraABandeja">A versão dos jogadores com a bandeja aberta (sem os valores, se não for pública).</param>
    public async Task RolagemCriadaAsync(
        Guid campanhaId,
        Guid autorId,
        Guid mestreId,
        RolagemResponse completa,
        RolagemResponse paraOMestre,
        RolagemResponse paraABandeja,
        CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.RolagemCriadaAsync(campanhaId, autorId, mestreId, completa, paraOMestre, paraABandeja, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o RollCreated em tempo real");
        }
    }

    public async Task RolagemAlteradaAsync(
        Guid campanhaId,
        Guid autorId,
        Guid mestreId,
        RolagemResponse completa,
        RolagemResponse paraOMestre,
        RolagemResponse paraABandeja,
        CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.RolagemAlteradaAsync(campanhaId, autorId, mestreId, completa, paraOMestre, paraABandeja, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o RollUpdated em tempo real");
        }
    }

    public async Task RolagemReveladaAsync(Guid campanhaId, Guid autorId, RolagemResponse revelada, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.RolagemReveladaAsync(campanhaId, autorId, revelada, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o RollRevealed em tempo real");
        }
    }
}
