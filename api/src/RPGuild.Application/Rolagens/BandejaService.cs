using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.Campanhas;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// O modo da bandeja e a bandeja no detalhe da campanha (modo, quem está com ela aberta e o pedido aberto).
/// </summary>
public sealed class BandejaService(
    ICampanhaRepository campanhas,
    AcessoACampanha acessos,
    PedidoDeTesteService pedidos,
    EventosDaBandeja eventos) : IBandejaDaCampanha
{
    /// <summary>
    /// Só o mestre. O TrayModeChanged sai só se o modo mudou. O request já chega validado.
    /// </summary>
    public async Task<Resultado<ModoDaBandejaResponse>> MudarModoAsync(
        Guid userId, Guid campanhaId, MudarModoDaBandejaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        if (campanha.MudarModoDaBandeja(RegrasDaBandeja.Modo(request.Modo)!.Value))
        {
            await campanhas.SalvarAlteracoesAsync(cancellationToken);
            await eventos.ModoMudouAsync(campanhaId, campanha.ModoBandeja.Texto(), cancellationToken);
        }

        return new ModoDaBandejaResponse(campanha.ModoBandeja.Texto());
    }

    public async Task<BandejaDaCampanhaResponse> BandejaAsync(Campanha campanha, Guid userId, CancellationToken cancellationToken) =>
        new(
            campanha.ModoBandeja.Texto(),
            await eventos.PresentesAsync(campanha.Id, cancellationToken),
            await pedidos.AbertoAsync(campanha.Id, completo: campanha.OwnerId == userId, cancellationToken));
}
