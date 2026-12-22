using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.MapasMentais;

namespace RPGuild.Application.MapasMentais;

/// <summary>
/// Os mapas mentais compartilhados da campanha. Todos da mesa criam, renomeiam e editam; o mestre pode travar um mapa
/// (os jogadores só leem) e é o único que exclui. Cada mudança empurra o MindMapChanged. Os requests já chegam validados.
/// </summary>
public sealed class MapaMentalService(
    IMapaMentalRepository mapas,
    AcessoACampanha acessos,
    EventosDosMapasMentais eventos,
    ITransacao transacao,
    TimeProvider relogio)
{
    private const int RamosNoCartao = 4;

    public async Task<Resultado<List<MapaMentalNaListaResponse>>> ListarAsync(
        Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return (await mapas.ListarAsync(campanhaId, cancellationToken)).Select(NaLista).ToList();
    }

    public async Task<Resultado<MapaMentalResponse>> LerAsync(
        Guid userId, Guid campanhaId, Guid mapaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mapa = await mapas.LerAsync(campanhaId, mapaId, cancellationToken);
        return mapa is null ? ErrosDoMapaMental.NaoEncontrado : Resposta(mapa);
    }

    public async Task<Resultado<MapaMentalResponse>> CriarAsync(
        Guid userId, Guid campanhaId, CriarMapaMentalRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (await mapas.ContarAsync(campanhaId, cancellationToken) >= RegrasDoMapaMental.MaximoNaCampanha)
        {
            return ErrosDoMapaMental.MapasDemais;
        }

        var nome = request.Nome!.Trim();
        var mapa = MapaMental.Criar(campanhaId, nome, ConteudoDoMapaMental.Novo(nome).ParaJson(), relogio.GetUtcNow());
        await mapas.AdicionarAsync(mapa, cancellationToken);
        await mapas.SalvarAlteracoesAsync(cancellationToken);
        await eventos.MudouAsync(campanhaId, mapa.Id, "created", null, cancellationToken);
        return Resposta(mapa);
    }

    public async Task<Resultado<MapaMentalNaListaResponse>> EditarAsync(
        Guid userId, Guid campanhaId, Guid mapaId, EditarMapaMentalRequest request, CancellationToken cancellationToken)
    {
        var resultado = await AlterarAsync<MapaMentalNaListaResponse>(
            userId,
            campanhaId,
            mapaId,
            (mapa, mestre) =>
            {
                if (request.Travado is not null && !mestre)
                {
                    return ErrosDoMapaMental.SoOMestreTrava;
                }

                if (request.Nome is not null)
                {
                    mapa.Renomear(request.Nome.Trim(), relogio.GetUtcNow());
                }

                mapa.Travar(request.Travado ?? mapa.Travado);
                return NaLista(mapa);
            },
            cancellationToken);
        if (resultado.Sucesso)
        {
            await eventos.MudouAsync(campanhaId, mapaId, "updated", null, cancellationToken);
        }

        return resultado;
    }

    /// <summary>
    /// Mistura a mudança com o que os outros já gravaram: mudanças em itens diferentes nunca se perdem.
    /// </summary>
    public async Task<Resultado<MudancaDoMapaMental>> MudarConteudoAsync(
        Guid userId, Guid campanhaId, Guid mapaId, MudarMapaMentalRequest request, CancellationToken cancellationToken)
    {
        var resultado = await AlterarAsync<MudancaDoMapaMental>(
            userId,
            campanhaId,
            mapaId,
            (mapa, _) =>
            {
                var conteudo = ConteudoDoMapaMental.Ler(mapa.Conteudo);
                var (nos, ligacoes, apagados) = conteudo.Mudar(request.Nos ?? [], request.Ligacoes ?? [], request.Apagados ?? []);
                if (conteudo.Nos.Count > RegrasDoMapaMental.MaximoDeNos || conteudo.Ligacoes.Count > RegrasDoMapaMental.MaximoDeLigacoes)
                {
                    return ErrosDoMapaMental.GrandeDemais;
                }

                mapa.MudarConteudo(conteudo.ParaJson(), relogio.GetUtcNow());
                return new MudancaDoMapaMental(mapa.Versao, nos, ligacoes, apagados);
            },
            cancellationToken);
        if (resultado.Sucesso)
        {
            await eventos.MudouAsync(campanhaId, mapaId, "content", resultado.Valor, cancellationToken);
        }

        return resultado;
    }

    /// <summary>
    /// Só o mestre.
    /// </summary>
    public async Task<Resultado<Vazio>> ApagarAsync(Guid userId, Guid campanhaId, Guid mapaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var resultado = await AlterarAsync<Vazio>(
            userId,
            campanhaId,
            mapaId,
            (mapa, _) =>
            {
                mapas.Remover(mapa);
                return Vazio.Valor;
            },
            cancellationToken);
        if (resultado.Sucesso)
        {
            await eventos.MudouAsync(campanhaId, mapaId, "deleted", null, cancellationToken);
        }

        return resultado;
    }

    // Confere a trava com o mapa já preso na transação: a mudança que chega depois de o mestre travar não entra.
    private async Task<Resultado<T>> AlterarAsync<T>(
        Guid userId,
        Guid campanhaId,
        Guid mapaId,
        Func<MapaMental, bool, Resultado<T>> mudar,
        CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestre = acesso.Valor!.OwnerId == userId;
        Resultado<T> resultado = ErrosDoMapaMental.NaoEncontrado;
        await transacao.ExecutarAsync(
            async () =>
            {
                var mapa = await mapas.BuscarParaAlterarAsync(campanhaId, mapaId, cancellationToken);
                if (mapa is null)
                {
                    return;
                }

                resultado = mapa.Travado && !mestre ? ErrosDoMapaMental.Travado : mudar(mapa, mestre);
                if (resultado.Sucesso)
                {
                    await mapas.SalvarAlteracoesAsync(cancellationToken);
                }
            },
            cancellationToken);
        return resultado;
    }

    private static MapaMentalNaListaResponse NaLista(MapaMental m)
    {
        var conteudo = ConteudoDoMapaMental.Ler(m.Conteudo);
        return new(
            m.Id, m.Nome, m.Travado, conteudo.Nos.Count, [.. conteudo.FilhosDaRaiz().Take(RamosNoCartao).Select(n => n.Texto)], m.UpdatedAt);
    }

    private static MapaMentalResponse Resposta(MapaMental m)
    {
        var conteudo = ConteudoDoMapaMental.Ler(m.Conteudo);
        return new(m.Id, m.CampaignId, m.Nome, m.Travado, m.Versao, [.. conteudo.Nos], [.. conteudo.Ligacoes]);
    }
}
