using Microsoft.Extensions.Logging;

namespace RPGuild.Application.Veiculos;

/// <summary>
/// Porta para empurrar o VehiclesChanged no hub de campanha (SignalR, na Api).
/// </summary>
public interface IVeiculosTempoReal
{
    Task VeiculoMudouAsync(VeiculoMudouEvento evento, CancellationToken cancellationToken);
}

/// <param name="Acao">Um dos <see cref="AcoesNoVeiculo"/>.</param>
public sealed record VeiculoMudouEvento(Guid CampaignId, Guid? VehicleId, string Acao);

public static class AcoesNoVeiculo
{
    public const string Criado = "created";
    public const string Alterado = "updated";
    public const string Excluido = "deleted";
    public const string Batalha = "battle";
}

/// <summary>
/// Ponto único de emissão do evento dos veículos (só ids: o front busca de novo). Chame só depois de gravar. Uma falha
/// ao empurrar é registrada e não quebra a requisição.
/// </summary>
public sealed class EventosDeVeiculos(IVeiculosTempoReal tempoReal, ILogger<EventosDeVeiculos> logger)
{
    public async Task VeiculoAsync(Guid campanhaId, Guid? veiculoId, string acao, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.VeiculoMudouAsync(new VeiculoMudouEvento(campanhaId, veiculoId, acao), cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o VehiclesChanged {Acao} em tempo real", acao);
        }
    }
}
