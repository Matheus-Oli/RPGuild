using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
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
    ImagensDosMapasMentais imagens,
    IIdentityService identity,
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
        var mapa = await LerMapaAsync(userId, campanhaId, mapaId, cancellationToken);
        return mapa.Sucesso ? Resposta(mapa.Valor!) : mapa.Erro!;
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
        var mapa = MapaMental.Criar(campanhaId, nome, ConteudoDoMapaMental.Novo(nome).ParaJson(), await NomeAsync(userId, cancellationToken), relogio.GetUtcNow());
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
                    return Pronto<MapaMentalNaListaResponse>(ErrosDoMapaMental.SoOMestreTrava);
                }

                if (request.Nome is not null)
                {
                    mapa.Renomear(request.Nome.Trim(), relogio.GetUtcNow());
                }

                mapa.Travar(request.Travado ?? mapa.Travado);
                return Pronto<MapaMentalNaListaResponse>(NaLista(mapa));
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
        if (!imagens.SaoDoSite(request.Nos ?? []))
        {
            return ErrosDoMapaMental.ImagemDeFora;
        }

        var resultado = await AlterarAsync<MudancaDoMapaMental>(
            userId,
            campanhaId,
            mapaId,
            async (mapa, _) =>
            {
                var conteudo = ConteudoDoMapaMental.Ler(mapa.Conteudo);
                var (nos, ligacoes, apagados) = conteudo.Mudar(request.Nos ?? [], request.Ligacoes ?? [], request.Apagados ?? []);
                if (conteudo.Nos.Count > RegrasDoMapaMental.MaximoDeNos || conteudo.Ligacoes.Count > RegrasDoMapaMental.MaximoDeLigacoes)
                {
                    return ErrosDoMapaMental.GrandeDemais;
                }

                var json = conteudo.ParaJson();
                if (json.Length > RegrasDoMapaMental.ConteudoTamanhoMaximo)
                {
                    return ErrosDoMapaMental.PesadoDemais;
                }

                await GuardarVersaoAsync(mapa, apagados.Count >= RegrasDoMapaMental.MuitosApagados, cancellationToken);
                mapa.MudarConteudo(json, await NomeAsync(userId, cancellationToken), relogio.GetUtcNow());
                return new MudancaDoMapaMental(mapa.Versao, nos, ligacoes, apagados);
            },
            cancellationToken);
        if (resultado.Sucesso)
        {
            await eventos.MudouAsync(campanhaId, mapaId, "content", resultado.Valor, cancellationToken);
        }

        return resultado;
    }

    public async Task<Resultado<List<VersaoNaListaResponse>>> VersoesAsync(
        Guid userId, Guid campanhaId, Guid mapaId, CancellationToken cancellationToken)
    {
        var mapa = await LerMapaAsync(userId, campanhaId, mapaId, cancellationToken);
        return mapa.Sucesso
            ? (await mapas.VersoesAsync(mapaId, cancellationToken))
                .Select(v => new VersaoNaListaResponse(v.Id, v.MudadoEm, v.AutorNome, ConteudoDoMapaMental.Ler(v.Conteudo).Nos.Count))
                .ToList()
            : mapa.Erro!;
    }

    public async Task<Resultado<VersaoResponse>> VersaoAsync(
        Guid userId, Guid campanhaId, Guid mapaId, Guid versaoId, CancellationToken cancellationToken)
    {
        var mapa = await LerMapaAsync(userId, campanhaId, mapaId, cancellationToken);
        if (!mapa.Sucesso)
        {
            return mapa.Erro!;
        }

        var versao = await mapas.VersaoAsync(mapaId, versaoId, cancellationToken);
        if (versao is null)
        {
            return ErrosDoMapaMental.VersaoNaoEncontrada;
        }

        var conteudo = ConteudoDoMapaMental.Ler(versao.Conteudo);
        return new VersaoResponse(versao.Id, [.. conteudo.Nos], [.. conteudo.Ligacoes]);
    }

    /// <summary>
    /// O mapa volta a ser como na versão. O estado de agora vira uma versão também: dá para voltar atrás.
    /// </summary>
    public async Task<Resultado<MudancaDoMapaMental>> VoltarParaAsync(
        Guid userId, Guid campanhaId, Guid mapaId, Guid versaoId, CancellationToken cancellationToken)
    {
        var resultado = await AlterarAsync<MudancaDoMapaMental>(
            userId,
            campanhaId,
            mapaId,
            async (mapa, _) =>
            {
                var versao = await mapas.VersaoAsync(mapaId, versaoId, cancellationToken);
                if (versao is null)
                {
                    return ErrosDoMapaMental.VersaoNaoEncontrada;
                }

                await GuardarVersaoAsync(mapa, mesmoRecente: true, cancellationToken);
                var conteudo = ConteudoDoMapaMental.Ler(mapa.Conteudo);
                var (nos, ligacoes, apagados) = conteudo.VoltarPara(ConteudoDoMapaMental.Ler(versao.Conteudo));
                mapa.MudarConteudo(conteudo.ParaJson(), await NomeAsync(userId, cancellationToken), relogio.GetUtcNow());
                return new MudancaDoMapaMental(mapa.Versao, nos, ligacoes, apagados);
            },
            cancellationToken);
        if (resultado.Sucesso)
        {
            await eventos.MudouAsync(campanhaId, mapaId, "content", resultado.Valor, cancellationToken);
        }

        return resultado;
    }

    public async Task<Resultado<List<ComentarioResponse>>> ComentariosAsync(
        Guid userId, Guid campanhaId, Guid mapaId, CancellationToken cancellationToken)
    {
        var mapa = await LerMapaAsync(userId, campanhaId, mapaId, cancellationToken);
        return mapa.Sucesso
            ? (await mapas.ComentariosAsync(mapaId, cancellationToken)).Select(Resposta).ToList()
            : mapa.Erro!;
    }

    public async Task<Resultado<ComentarioResponse>> ComentarAsync(
        Guid userId, Guid campanhaId, Guid mapaId, ComentarRequest request, CancellationToken cancellationToken)
    {
        var resultado = await AlterarAsync<ComentarioResponse>(
            userId,
            campanhaId,
            mapaId,
            async (mapa, _) =>
            {
                if (!ConteudoDoMapaMental.Ler(mapa.Conteudo).Tem(request.NoId!))
                {
                    return ErrosDoMapaMental.ItemNaoEncontrado;
                }

                if (await mapas.ContarComentariosAsync(mapaId, cancellationToken) >= RegrasDoMapaMental.MaximoDeComentarios)
                {
                    return ErrosDoMapaMental.ComentariosDemais;
                }

                var comentario = ComentarioDoMapaMental.Criar(
                    mapaId,
                    request.NoId!,
                    userId,
                    await NomeAsync(userId, cancellationToken) ?? string.Empty,
                    request.Texto!.Trim(),
                    relogio.GetUtcNow());
                mapas.Adicionar(comentario);
                return Resposta(comentario);
            },
            cancellationToken);
        if (resultado.Sucesso)
        {
            await eventos.MudouAsync(campanhaId, mapaId, "comments", null, cancellationToken);
        }

        return resultado;
    }

    /// <summary>
    /// O autor ou o mestre.
    /// </summary>
    public async Task<Resultado<Vazio>> ApagarComentarioAsync(
        Guid userId, Guid campanhaId, Guid mapaId, Guid comentarioId, CancellationToken cancellationToken)
    {
        var resultado = await AlterarAsync<Vazio>(
            userId,
            campanhaId,
            mapaId,
            async (_, mestre) =>
            {
                var comentario = await mapas.ComentarioAsync(mapaId, comentarioId, cancellationToken);
                if (comentario is null)
                {
                    return ErrosDoMapaMental.ComentarioNaoEncontrado;
                }

                if (!mestre && comentario.UserId != userId)
                {
                    return ErrosDoMapaMental.ComentarioDeOutro;
                }

                mapas.Remover(comentario);
                return Vazio.Valor;
            },
            cancellationToken);
        if (resultado.Sucesso)
        {
            await eventos.MudouAsync(campanhaId, mapaId, "comments", null, cancellationToken);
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

        var imagensDoMapa = await imagens.PathsAsync(campanhaId, mapaId, cancellationToken);
        var resultado = await AlterarAsync<Vazio>(
            userId,
            campanhaId,
            mapaId,
            (mapa, _) =>
            {
                mapas.Remover(mapa);
                return Pronto<Vazio>(Vazio.Valor);
            },
            cancellationToken);
        if (resultado.Sucesso)
        {
            await imagens.ApagarSemUsoAsync(imagensDoMapa, cancellationToken);
            await eventos.MudouAsync(campanhaId, mapaId, "deleted", null, cancellationToken);
        }

        return resultado;
    }

    // Confere a trava com o mapa já preso na transação: a mudança que chega depois de o mestre travar não entra.
    private async Task<Resultado<T>> AlterarAsync<T>(
        Guid userId,
        Guid campanhaId,
        Guid mapaId,
        Func<MapaMental, bool, Task<Resultado<T>>> mudar,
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

                resultado = mapa.Travado && !mestre ? ErrosDoMapaMental.Travado : await mudar(mapa, mestre);
                if (resultado.Sucesso)
                {
                    await mapas.SalvarAlteracoesAsync(cancellationToken);
                }
            },
            cancellationToken);
        return resultado;
    }

    private async Task<Resultado<MapaMental>> LerMapaAsync(
        Guid userId, Guid campanhaId, Guid mapaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return await mapas.LerAsync(campanhaId, mapaId, cancellationToken) is { } mapa ? mapa : ErrosDoMapaMental.NaoEncontrado;
    }

    // Chame antes de mudar o conteúdo: guarda como o mapa está agora. Um mapa só com a raiz não vale uma versão.
    private async Task GuardarVersaoAsync(MapaMental mapa, bool mesmoRecente, CancellationToken cancellationToken)
    {
        if (ConteudoDoMapaMental.Ler(mapa.Conteudo).Nos.Count <= 1)
        {
            return;
        }

        var agora = relogio.GetUtcNow();
        var ultima = await mapas.UltimaVersaoEmAsync(mapa.Id, cancellationToken);
        if (mesmoRecente || ultima is null || agora - ultima >= RegrasDoMapaMental.IntervaloEntreVersoes)
        {
            await mapas.GuardarVersaoAsync(VersaoDoMapaMental.De(mapa, agora), RegrasDoMapaMental.MaximoDeVersoes, cancellationToken);
        }
    }

    private async Task<string?> NomeAsync(Guid userId, CancellationToken cancellationToken) =>
        (await identity.BuscarPerfilAsync(userId, cancellationToken))?.Nome;

    private static Task<Resultado<T>> Pronto<T>(Resultado<T> resultado) => Task.FromResult(resultado);

    private static ComentarioResponse Resposta(ComentarioDoMapaMental c) =>
        new(c.Id, c.NoId, c.UserId, c.AutorNome, c.Texto, c.CreatedAt);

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
