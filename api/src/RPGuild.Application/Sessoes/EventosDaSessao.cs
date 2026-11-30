using Microsoft.Extensions.Logging;
using RPGuild.Domain.Sessoes;

namespace RPGuild.Application.Sessoes;

/// <summary>
/// Ponto único de emissão do SessionChanged. Chame só depois de gravar no banco.
/// Uma falha ao empurrar é registrada (só o tipo, sem dados pessoais) e não quebra a requisição.
/// </summary>
public sealed class EventosDaSessao(ISessaoTempoReal tempoReal, ILogger<EventosDaSessao> logger)
{
    public async Task SessaoMudouAsync(Sessao sessao, string tipo, CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.SessaoMudouAsync(new SessaoMudouEvento(sessao.Id, sessao.CampaignId, tipo), cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o evento de sessão {Tipo} em tempo real", tipo);
        }
    }
}
