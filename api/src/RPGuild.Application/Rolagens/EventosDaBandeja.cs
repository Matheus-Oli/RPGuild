using Microsoft.Extensions.Logging;
using RPGuild.Application.Campanhas;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Quem está com a bandeja aberta em cada campanha. Implementada na Api, a partir das conexões do hub de campanha:
/// o usuário está presente se pelo menos uma conexão dele abriu a bandeja.
/// </summary>
public interface IPresencaNaBandeja
{
    IReadOnlyCollection<Guid> UsuariosNaBandeja(Guid campanhaId);

    bool EstaNaBandeja(Guid campanhaId, Guid userId);
}

/// <summary>
/// Porta para empurrar os eventos da bandeja no hub de campanha (SignalR, na Api). Use pelo <see cref="EventosDaBandeja"/>,
/// que só chama depois de gravar e não deixa uma falha quebrar a requisição.
/// </summary>
public interface IBandejaTempoReal
{
    /// <summary>
    /// Para o grupo da campanha.
    /// </summary>
    Task PresencaMudouAsync(Guid campanhaId, PresencaNaBandejaEvento evento, CancellationToken cancellationToken);

    /// <summary>
    /// Para o grupo da campanha.
    /// </summary>
    Task ModoMudouAsync(Guid campanhaId, ModoDaBandejaEvento evento, CancellationToken cancellationToken);

    /// <summary>
    /// <paramref name="completo"/> para o grupo do mestre; <paramref name="semCd"/> para as outras conexões do grupo da
    /// campanha (as do mestre ficam de fora).
    /// </summary>
    Task PedidoMudouAsync(
        Guid campanhaId, Guid mestreId, PedidoDeTesteMudouEvento completo, PedidoDeTesteMudouEvento semCd, CancellationToken cancellationToken);

    /// <summary>
    /// <paramref name="completo"/> para o grupo do mestre; <paramref name="semDefesas"/> (sem as defesas escondidas) para as
    /// outras conexões do grupo da campanha.
    /// </summary>
    Task AlvosMudaramAsync(
        Guid campanhaId, Guid mestreId, AlvosDoConflitoEvento completo, AlvosDoConflitoEvento semDefesas, CancellationToken cancellationToken);
}

/// <param name="Usuarios">Quem está com a bandeja aberta agora.</param>
public sealed record PresencaNaBandejaEvento(Guid CampaignId, IReadOnlyList<PessoaDaCampanhaResponse> Usuarios);

public sealed record ModoDaBandejaEvento(Guid CampaignId, string Modo);

public sealed record PedidoDeTesteMudouEvento(PedidoDeTesteResponse Pedido);

/// <summary>
/// Ponto único de emissão do TrayPresenceChanged, do TrayModeChanged e do RollRequestChanged. Chame só depois de gravar
/// no banco. Uma falha ao empurrar é registrada e não quebra a requisição.
/// </summary>
public sealed class EventosDaBandeja(
    IBandejaTempoReal tempoReal,
    IPresencaNaBandeja presenca,
    IRolagemRepository rolagens,
    RespostasDasRolagens respostas,
    ILogger<EventosDaBandeja> logger)
{
    /// <summary>
    /// A lista de quem está com a bandeja aberta mudou: sai a lista inteira, como está agora.
    /// </summary>
    public Task PresencaMudouAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        EmpurrarAsync(
            "TrayPresenceChanged",
            async () => await tempoReal.PresencaMudouAsync(
                campanhaId, new PresencaNaBandejaEvento(campanhaId, await PresentesAsync(campanhaId, cancellationToken)), cancellationToken));

    public Task ModoMudouAsync(Guid campanhaId, string modo, CancellationToken cancellationToken) =>
        EmpurrarAsync("TrayModeChanged", () => tempoReal.ModoMudouAsync(campanhaId, new ModoDaBandejaEvento(campanhaId, modo), cancellationToken));

    public Task PedidoMudouAsync(Guid campanhaId, Guid mestreId, PedidoGuardado pedido, CancellationToken cancellationToken) =>
        EmpurrarAsync(
            "RollRequestChanged",
            () => tempoReal.PedidoMudouAsync(
                campanhaId,
                mestreId,
                new PedidoDeTesteMudouEvento(respostas.Pedido(pedido, completo: true)),
                new PedidoDeTesteMudouEvento(respostas.Pedido(pedido, completo: false)),
                cancellationToken));

    public Task AlvosMudaramAsync(Guid campanhaId, Guid mestreId, IReadOnlyList<AlvoDoConflito> alvos, CancellationToken cancellationToken) =>
        EmpurrarAsync(
            "TrayTargetsChanged",
            () => tempoReal.AlvosMudaramAsync(
                campanhaId,
                mestreId,
                new AlvosDoConflitoEvento(campanhaId, alvos),
                new AlvosDoConflitoEvento(campanhaId, RegrasDosAlvos.ParaQuemVe(alvos, completo: false)),
                cancellationToken));

    /// <summary>
    /// Quem está com a bandeja aberta, em ordem de nome.
    /// </summary>
    public async Task<IReadOnlyList<PessoaDaCampanhaResponse>> PresentesAsync(Guid campanhaId, CancellationToken cancellationToken)
    {
        var ids = presenca.UsuariosNaBandeja(campanhaId);
        return ids.Count == 0 ? [] : [.. (await rolagens.PessoasAsync(campanhaId, ids, cancellationToken)).Select(respostas.Pessoa)];
    }

    private async Task EmpurrarAsync(string evento, Func<Task> empurrar)
    {
        try
        {
            await empurrar();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao empurrar o {Evento} em tempo real", evento);
        }
    }
}
