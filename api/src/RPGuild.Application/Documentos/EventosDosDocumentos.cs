using Microsoft.Extensions.Logging;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

/// <summary>
/// Porta para empurrar o DocumentChanged no hub de campanha (SignalR, na Api). Use pelo <see cref="EventosDosDocumentos"/>,
/// que só chama depois de gravar e não deixa uma falha quebrar a requisição.
/// </summary>
public interface IDocumentoTempoReal
{
    /// <summary>
    /// Para o grupo da campanha (todos com ela aberta).
    /// </summary>
    Task ParaOGrupoAsync(Guid campanhaId, DocumentoMudouEvento evento, CancellationToken cancellationToken);

    /// <summary>
    /// Para o dono (todas as conexões dele) e o grupo do mestre da campanha.
    /// </summary>
    Task ParaODonoEOMestreAsync(Guid campanhaId, Guid donoId, Guid mestreId, DocumentoMudouEvento evento, CancellationToken cancellationToken);
}

/// <summary>
/// Sem título nem conteúdo: o front busca de novo.
/// </summary>
/// <param name="ItemTipo">"pasta" ou "documento".</param>
/// <param name="Acao">"criado", "alterado", "movido" ou "excluido".</param>
public sealed record DocumentoMudouEvento(Guid CampaignId, Guid DonoId, string ItemTipo, Guid ItemId, string Acao);

public static class AcoesNoDocumento
{
    public const string Criado = "criado";
    public const string Alterado = "alterado";
    public const string Movido = "movido";
    public const string Excluido = "excluido";
}

/// <summary>
/// Ponto único de emissão do DocumentChanged. Chame só depois de gravar no banco. Pasta, ou documento privado antes e
/// depois da ação: só o dono e o mestre. Documento público antes ou depois: o grupo da campanha. Uma falha ao empurrar é
/// registrada e não quebra a requisição.
/// </summary>
public sealed class EventosDosDocumentos(IDocumentoTempoReal tempoReal, ILogger<EventosDosDocumentos> logger)
{
    public Task PastaAsync(Pasta pasta, Guid mestreId, string acao, CancellationToken cancellationToken) =>
        EmpurrarAsync(
            acao,
            () => tempoReal.ParaODonoEOMestreAsync(
                pasta.CampaignId,
                pasta.OwnerId,
                mestreId,
                new DocumentoMudouEvento(pasta.CampaignId, pasta.OwnerId, RegrasDeDocumento.TipoPasta, pasta.Id, acao),
                cancellationToken));

    /// <param name="publico">Se o documento era público antes ou ficou público depois da ação.</param>
    public Task DocumentoAsync(
        Guid campanhaId, Guid donoId, Guid documentoId, bool publico, Guid mestreId, string acao, CancellationToken cancellationToken)
    {
        var evento = new DocumentoMudouEvento(campanhaId, donoId, RegrasDeDocumento.TipoDocumento, documentoId, acao);
        return EmpurrarAsync(
            acao,
            () => publico
                ? tempoReal.ParaOGrupoAsync(campanhaId, evento, cancellationToken)
                : tempoReal.ParaODonoEOMestreAsync(campanhaId, donoId, mestreId, evento, cancellationToken));
    }

    /// <summary>
    /// Na remoção do jogador, que já saiu da campanha: documento privado vai só para o mestre.
    /// </summary>
    public Task DocumentoNaSaidaAsync(
        Guid campanhaId, Guid donoId, Guid documentoId, bool publico, Guid mestreId, string acao, CancellationToken cancellationToken)
    {
        var evento = new DocumentoMudouEvento(campanhaId, donoId, RegrasDeDocumento.TipoDocumento, documentoId, acao);
        return EmpurrarAsync(
            acao,
            () => publico
                ? tempoReal.ParaOGrupoAsync(campanhaId, evento, cancellationToken)
                : tempoReal.ParaODonoEOMestreAsync(campanhaId, mestreId, mestreId, evento, cancellationToken));
    }

    private async Task EmpurrarAsync(string acao, Func<Task> empurrar)
    {
        try
        {
            await empurrar();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o DocumentChanged {Acao} em tempo real", acao);
        }
    }
}
