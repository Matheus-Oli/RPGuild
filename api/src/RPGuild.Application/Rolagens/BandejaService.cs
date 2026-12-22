using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Domain.Campanhas;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// O modo da bandeja e a bandeja no detalhe da campanha (modo, quem está com ela aberta e o pedido aberto).
/// </summary>
public sealed class BandejaService(
    ICampanhaRepository campanhas,
    IFichaRepository fichas,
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

    /// <summary>
    /// Fabula Ultima, só o mestre: troca a lista inteira dos alvos do conflito (lista vazia limpa). O id de um alvo que já
    /// existe se mantém; alvo novo ganha id. Um alvo pode apontar para uma ficha da campanha (`characterId`). O TrayTargetsChanged sai só se algo mudou (completo para o mestre, sem as
    /// defesas escondidas para os outros). O request já chega validado.
    /// </summary>
    public async Task<Resultado<AlvosDoConflitoResponse>> TrocarAlvosAsync(
        Guid userId, Guid campanhaId, TrocarAlvosDoConflitoRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        var ligadas = request.Alvos!.Where(a => a.FichaId is not null).Select(a => a.FichaId!.Value).ToHashSet();
        if (ligadas.Count > 0)
        {
            var daCampanha = (await fichas.ListarDaCampanhaAsync(campanhaId, campanha.OwnerId, null, cancellationToken))
                .Select(f => f.Id)
                .ToHashSet();
            if (!ligadas.IsSubsetOf(daCampanha))
            {
                return ErrosDeRolagem.FichaDoAlvoForaDaCampanha;
            }
        }

        var existentes = RegrasDosAlvos.Ler(campanha).Select(a => a.Id).ToHashSet();
        var alvos = request.Alvos!
            .Select(a => new AlvoDoConflito(
                a.Id is { } id && existentes.Contains(id) ? id : Guid.NewGuid(),
                a.Nome.Trim(),
                a.Defesa,
                a.DefesaMagica,
                a.Escondida,
                a.FichaId))
            .ToList();
        if (campanha.TrocarAlvosDoConflito(RegrasDosAlvos.Gravar(alvos)))
        {
            await campanhas.SalvarAlteracoesAsync(cancellationToken);
            await eventos.AlvosMudaramAsync(campanhaId, campanha.OwnerId, alvos, cancellationToken);
        }

        return new AlvosDoConflitoResponse(alvos);
    }

    public async Task<BandejaDaCampanhaResponse> BandejaAsync(Campanha campanha, Guid userId, CancellationToken cancellationToken) =>
        new(
            campanha.ModoBandeja.Texto(),
            await eventos.PresentesAsync(campanha.Id, cancellationToken),
            await pedidos.AbertoAsync(campanha.Id, completo: campanha.OwnerId == userId, cancellationToken),
            RegrasDosAlvos.ParaQuemVe(RegrasDosAlvos.Ler(campanha), completo: campanha.OwnerId == userId));
}
