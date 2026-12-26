using System.Text.Json;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Application.Sessoes;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Rolagens da campanha, sorteadas no servidor. Ninguém edita nem apaga; as listas só mostram os últimos 7 dias.
/// Na rolagem oculta, só o mestre recebe os valores.
/// </summary>
public sealed class RolagemService(
    IRolagemRepository rolagens,
    AcessoACampanha acessos,
    IDados dados,
    EventosDasRolagens eventos,
    EventosDaBandeja eventosDaBandeja,
    RespostasDasRolagens respostas,
    EstatisticasDeRolagem estatisticas,
    ITransacao transacao,
    AgendaOptions agenda,
    TimeProvider relogio)
{
    /// <summary>
    /// Com ficha, só as suas (o mestre, só as dele: os NPCs). Sem ficha, rolagem livre de qualquer membro. A oculta é só do
    /// mestre e só pela bandeja. Fora do modo livre, o jogador só rola respondendo a um pedido aberto em que foi chamado
    /// (o mestre nunca é barrado pelo modo). Na bandeja, cada pessoa espera 4 s entre uma rolagem e outra. A resposta a um
    /// pedido preenche o chamado e, quando todos rolaram, encerra o pedido na mesma transação. O request já chega
    /// validado. Quem rolou recebe sempre os valores; ele, o mestre e quem está com a bandeja aberta recebem o RollCreated.
    /// </summary>
    public async Task<Resultado<RolagemCriadaResponse>> RolarAsync(
        Guid userId, Guid campanhaId, RolarRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        var mestreId = campanha.OwnerId;
        var origem = RegrasDeRolagem.Origem(request.Origem)!.Value;
        var modo = request.Modo is null ? ModoDaRolagem.Normal : RegrasDeRolagem.Modo(request.Modo)!.Value;
        var visibilidade = request.Visibilidade is null
            ? VisibilidadeDaRolagem.Publica
            : RegrasDeRolagem.Visibilidade(request.Visibilidade)!.Value;

        FichaParaRolar? ficha = null;
        if (request.CharacterId is { } fichaId)
        {
            ficha = await rolagens.FichaAsync(fichaId, cancellationToken);
            if (ficha is null || ficha.CampanhaId != campanhaId)
            {
                return ErrosDeFicha.FichaNaoEncontrada;
            }

            if (ficha.DonoId != userId)
            {
                return ErrosDeRolagem.SoComAsSuasFichas;
            }
        }

        // O mestre que esconde a própria rolagem faz a oculta dele (só na bandeja), seja "hidden" ou "gm_hidden".
        if (visibilidade == VisibilidadeDaRolagem.Escondida && userId == mestreId && origem == OrigemDaRolagem.Bandeja)
        {
            visibilidade = VisibilidadeDaRolagem.OcultaMestre;
        }

        if (visibilidade == VisibilidadeDaRolagem.OcultaMestre)
        {
            if (userId != mestreId)
            {
                return ErrosDeRolagem.OcultaSoDoMestre;
            }

            if (origem != OrigemDaRolagem.Bandeja)
            {
                return ErrosDeRolagem.OcultaSoNaBandeja;
            }
        }

        if (visibilidade == VisibilidadeDaRolagem.Escondida && userId != mestreId && !campanha.OpcoesDeRegras.PermitirRolagensEscondidas)
        {
            return ErrosDeRolagem.EscondidaDesligada;
        }

        if (request.ForcadaDe is not null && (ficha is null || request.PedidoId is not null))
        {
            return ErrosDeRolagem.NaoDaParaForcar("Force pela ficha que rolou o teste, sem responder a outro pedido.");
        }

        if (request.PedidoId is not null)
        {
            // Os dados livres não usam nada da ficha: quem ainda não tem uma também responde.
            if (ficha is null && request.Teste?.Tipo.Trim() != RegrasDaBandeja.TipoLivre)
            {
                return ErrosDaBandeja.PedidoSemFicha;
            }

            if (visibilidade == VisibilidadeDaRolagem.OcultaMestre)
            {
                return ErrosDaBandeja.PedidoSoPublica;
            }
        }
        else if (request.ForcadaDe is null && userId != mestreId && campanha.ModoBandeja != ModoDaBandeja.Livre)
        {
            return campanha.ModoBandeja == ModoDaBandeja.Pausada ? ErrosDaBandeja.BandejaPausada : ErrosDaBandeja.ForaDoPedido;
        }

        AlvoDoConflito? alvoDoAtaque = null;
        if (request.Teste?.AlvoId is { } alvoId)
        {
            alvoDoAtaque = RegrasDosAlvos.Achar(campanha, alvoId);
            if (alvoDoAtaque is null)
            {
                return ErrosDeRolagem.AlvoNaoEncontrado;
            }

            if (request.Teste.Arma?.Magica == true && alvoDoAtaque.DefesaMagica is null)
            {
                return ErrosDeRolagem.AlvoSemDefesaMagica;
            }
        }

        List<AlvoDoConflito>? alvosDoFeitico = null;
        if (request.Teste?.AlvosIds is { } alvosIds)
        {
            alvosDoFeitico = [];
            foreach (var id in alvosIds)
            {
                if (RegrasDosAlvos.Achar(campanha, id) is not { } alvo)
                {
                    return ErrosDeRolagem.AlvoNaoEncontrado;
                }

                if (alvo.DefesaMagica is null)
                {
                    return ErrosDeRolagem.AlvoSemDefesaMagica;
                }

                alvosDoFeitico.Add(alvo);
            }
        }

        var formula = FormulaDeDados.Interpretar(request.Formula, modo, request.DadosDeBonus ?? 0, request.DadosDePenalidade ?? 0);
        if (!formula.Sucesso)
        {
            return formula.Erro!;
        }

        // Estudar um NPC (passo 18): a ficha precisa ser de um NPC do mestre, desta campanha, e estar em cena.
        FichaParaRolar? npcEstudado = null;
        if (request.Teste?.EstudoDe is { } npcId)
        {
            npcEstudado = await rolagens.FichaAsync(npcId, cancellationToken);
            if (npcEstudado is null || npcEstudado.CampanhaId != campanhaId || npcEstudado.DonoId != mestreId
                || !EstudoDeNpc.PodeEstudar(npcEstudado.Dados))
            {
                return ErrosDeRolagem.NpcNaoEstudavel;
            }
        }

        var rolada = formula.Valor!.Rolar(dados);
        if (!rolada.Sucesso)
        {
            return rolada.Erro!;
        }

        if (request.Teste?.Atributos is not null && !CheckDoFabulaUltima.FormulaValida(formula.Valor.Final))
        {
            return ErrosDeRolagem.FormulaDoCheck;
        }

        var teste = TesteComNivel(request, rolada.Valor!, dados, alvoDoAtaque, alvosDoFeitico);
        if (!teste.Sucesso)
        {
            return teste.Erro!;
        }

        var testeRolado = teste.Valor;
        if (npcEstudado is not null && testeRolado is not null)
        {
            testeRolado = testeRolado with
            {
                Estudo = EstudoComOmnidex(npcEstudado, ficha, rolada.Valor!.Total, testeRolado.Fumble == true),
            };
        }

        Erro? erro = null;
        Rolagem? rolagem = null;
        Rolagem? forcada = null;
        PedidoDeTeste? pedido = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                if (request.PedidoId is { } pedidoId)
                {
                    pedido = await rolagens.PedidoParaAlterarAsync(pedidoId, cancellationToken);
                    erro = ErroNaResposta(pedido, campanhaId, userId, testeRolado, formula.Valor.Final);
                    if (erro is not null)
                    {
                        return;
                    }

                    // No pedido cego, a resposta sai cega para o mestre, seja qual for a visibilidade enviada.
                    if (pedido!.Cego)
                    {
                        visibilidade = VisibilidadeDaRolagem.CegaMestre;
                    }
                }

                if (request.ForcadaDe is { } forcadaId)
                {
                    forcada = await rolagens.ParaAlterarAsync(forcadaId, cancellationToken);
                    erro = await ErroAoForcarAsync(forcada, campanhaId, userId, ficha!.Id, testeRolado!, cancellationToken);
                    if (erro is not null)
                    {
                        return;
                    }

                    if (forcada!.PedidoId is { } pedidoDaForcada)
                    {
                        // A forçada passa a ser a resposta do chamado (e sai cega, se o pedido era cego).
                        pedido = await rolagens.PedidoParaAlterarAsync(pedidoDaForcada, cancellationToken);
                        if (pedido?.Cego == true)
                        {
                            visibilidade = VisibilidadeDaRolagem.CegaMestre;
                        }
                    }
                    else if (userId != mestreId && campanha.ModoBandeja != ModoDaBandeja.Livre)
                    {
                        erro = campanha.ModoBandeja == ModoDaBandeja.Pausada ? ErrosDaBandeja.BandejaPausada : ErrosDaBandeja.ForaDoPedido;
                        return;
                    }

                    testeRolado = testeRolado! with
                    {
                        Forcada = true,
                        ForcadaDe = forcada.Id,
                        ComoForcou = string.IsNullOrWhiteSpace(request.ComoForcou) ? null : request.ComoForcou.Trim(),
                    };
                }

                // A trava faz duas rolagens de bandeja da mesma pessoa conferirem a espera uma depois da outra.
                if (origem == OrigemDaRolagem.Bandeja)
                {
                    await rolagens.TravarEsperaAsync(campanhaId, userId, cancellationToken);
                    var ultima = await rolagens.UltimaDeBandejaAsync(campanhaId, userId, cancellationToken);
                    var falta = ultima is null ? TimeSpan.Zero : ultima.Value + RegrasDaBandeja.Espera - relogio.GetUtcNow();
                    if (falta > TimeSpan.Zero)
                    {
                        erro = ErrosDaBandeja.Espere((int)Math.Ceiling(falta.TotalSeconds));
                        return;
                    }
                }

                var agora = relogio.GetUtcNow();
                rolagem = Rolagem.Criar(
                    campanhaId,
                    userId,
                    ficha?.Id,
                    ficha?.Nome,
                    origem,
                    string.IsNullOrWhiteSpace(request.Descricao) ? null : request.Descricao.Trim(),
                    request.Formula,
                    formula.Valor.Final,
                    modo,
                    visibilidade,
                    testeRolado is null ? null : JsonSerializer.Serialize(testeRolado, RegrasDeRolagem.Json),
                    pedido?.Id,
                    JsonSerializer.Serialize(rolada.Valor!.Resultados, RegrasDeRolagem.Json),
                    rolada.Valor.Total,
                    agora);
                await rolagens.AdicionarAsync(rolagem, cancellationToken);
                if (forcada is not null)
                {
                    forcada.TrocarTeste(JsonSerializer.Serialize(LerTeste(forcada)! with { ForcadaPor = rolagem.Id }, RegrasDeRolagem.Json));
                    pedido?.TrocarResposta(userId, forcada.Id, rolagem.Id);
                }
                else
                {
                    pedido?.Responder(userId, rolagem.Id, agora);
                }

                await rolagens.SalvarAlteracoesAsync(cancellationToken);
                await estatisticas.ContarAsync(rolagem, campanha.SystemId, cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        var guardada = new RolagemGuardada(rolagem!, await rolagens.PessoaAsync(rolagem!.CampaignId, userId, cancellationToken));
        var corDoDado = guardada.Autor.CorDoDado;
        var completa = new RolagemCriadaResponse(respostas.Rolagem(guardada, completa: true), corDoDado);
        var paraABandeja = visibilidade == VisibilidadeDaRolagem.Publica
            ? completa
            : new RolagemCriadaResponse(respostas.Rolagem(guardada, completa: false), corDoDado);
        var paraOMestre = RespostasDasRolagens.PodeVerOsValores(rolagem!, mestreId, mestreId) ? completa : paraABandeja;
        await eventos.RolagemCriadaAsync(campanhaId, userId, mestreId, completa, paraOMestre, paraABandeja, cancellationToken);
        if (forcada is not null)
        {
            await AvisarAlteradaAsync(forcada, mestreId, cancellationToken);
        }

        if (pedido is not null)
        {
            await eventosDaBandeja.PedidoMudouAsync(campanhaId, mestreId, await rolagens.GuardadoAsync(pedido, cancellationToken), cancellationToken);
        }

        return completa;
    }

    /// <summary>
    /// Quem rolou mostra os valores da rolagem escondida (ou oculta, ou cega) para todos. Não tem volta. Para quem não vê
    /// a rolagem (ou fora dos 7 dias), 404; de outra pessoa, 403; pública ou já revelada, 409. Avisa a mesa com o
    /// RollRevealed e, se a rolagem respondeu a um pedido, com o RollRequestChanged.
    /// </summary>
    public async Task<Resultado<RolagemResponse>> RevelarAsync(
        Guid userId, Guid campanhaId, Guid rolagemId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        Erro? erro = null;
        Rolagem? rolagem = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                rolagem = await rolagens.ParaAlterarAsync(rolagemId, cancellationToken);
                if (rolagem is null || rolagem.CampaignId != campanhaId || rolagem.CreatedAt < Desde())
                {
                    erro = ErrosDeRolagem.NaoEncontrada;
                    return;
                }

                if (rolagem.UserId != userId)
                {
                    // Quem não vê os valores nem fica sabendo que a rolagem existe por aqui.
                    erro = RespostasDasRolagens.PodeVerOsValores(rolagem, userId, mestreId)
                        ? ErrosDeRolagem.SoQuemRolouRevela
                        : ErrosDeRolagem.NaoEncontrada;
                    return;
                }

                if (!rolagem.Revelar(relogio.GetUtcNow()))
                {
                    erro = ErrosDeRolagem.NadaARevelar;
                    return;
                }

                await rolagens.SalvarAlteracoesAsync(cancellationToken);
                await estatisticas.ContarAsync(rolagem, acesso.Valor.SystemId, cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        var revelada = respostas.Rolagem(new RolagemGuardada(rolagem!, await rolagens.PessoaAsync(rolagem!.CampaignId, userId, cancellationToken)), completa: true);
        await eventos.RolagemReveladaAsync(campanhaId, userId, revelada, cancellationToken);
        if (rolagem!.PedidoId is { } pedidoId && await rolagens.PedidoAsync(pedidoId, cancellationToken) is { } pedido)
        {
            await eventosDaBandeja.PedidoMudouAsync(campanhaId, mestreId, await rolagens.GuardadoAsync(pedido, cancellationToken), cancellationToken);
        }

        return revelada;
    }

    /// <summary>
    /// O histórico da ficha: só o dono e o mestre da campanha (para os outros, a ficha "não existe").
    /// </summary>
    public async Task<Resultado<PaginaDeRolagensResponse>> HistoricoDaFichaAsync(
        Guid userId, Guid fichaId, HistoricoDaFichaRequest request, CancellationToken cancellationToken)
    {
        var ficha = await rolagens.FichaAsync(fichaId, cancellationToken);
        if (ficha is null || (ficha.DonoId != userId && ficha.MestreId != userId))
        {
            return ErrosDeFicha.FichaNaoEncontrada;
        }

        return await PaginaAsync(
            new FiltroDeRolagens(Desde(), FichaId: fichaId), request.Cursor, request.LimiteEfetivo, userId, ficha.MestreId, cancellationToken);
    }

    /// <summary>
    /// O histórico curto da bandeja, para qualquer membro: as últimas rolagens e os pedidos encerrados da campanha,
    /// misturados pela data (a da rolagem; a do encerramento, no pedido). O limite conta os dois.
    /// </summary>
    public async Task<Resultado<ItemDoFeedResponse[]>> FeedAsync(
        Guid userId, Guid campanhaId, FeedDeRolagensRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        var limite = request.LimiteEfetivo;
        var desde = Desde();
        var lista = await rolagens.ListarAsync(new FiltroDeRolagens(desde, CampanhaId: campanhaId), null, limite, cancellationToken);
        var pedidos = await rolagens.EncerradosAsync(campanhaId, desde, limite, cancellationToken);

        return lista
            .Select(r => (
                Data: r.Rolagem.CreatedAt,
                Item: new ItemDoFeedResponse(
                    ItemDoFeedResponse.TipoRolagem, respostas.Rolagem(r, RespostasDasRolagens.PodeVerOsValores(r.Rolagem, userId, mestreId)), null)))
            .Concat(pedidos.Select(p => (
                Data: p.Pedido.EncerradoEm!.Value,
                Item: new ItemDoFeedResponse(ItemDoFeedResponse.TipoPedido, null, respostas.Pedido(p, completo: userId == mestreId)))))
            .OrderByDescending(i => i.Data)
            // O pedido que a última resposta encerrou tem a mesma data dela e vem antes (acima) dela. A ordenação é estável:
            // as rolagens mantêm a ordem da consulta.
            .ThenBy(i => i.Item.Tipo == ItemDoFeedResponse.TipoPedido ? 0 : 1)
            .Take(limite)
            .Select(i => i.Item)
            .ToArray();
    }

    /// <summary>
    /// O painel de rolagens, com filtros (o request já chega validado). O mestre vê todas as da campanha; o jogador, só as
    /// dele (o <c>userId</c> da query é ignorado), com os valores, e com os mesmos filtros e cursor.
    /// </summary>
    public async Task<Resultado<PaginaDeRolagensResponse>> PainelAsync(
        Guid userId, Guid campanhaId, PainelDeRolagensRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        var ehMestre = userId == mestreId;
        var desde = Desde();
        DateTimeOffset? ate = null;
        if (PainelDeRolagensRequest.LerDia(request.Dia) is { } dia)
        {
            var inicioDoDia = InicioDoDia(dia);
            desde = inicioDoDia > desde ? inicioDoDia : desde;
            ate = InicioDoDia(dia.AddDays(1));
        }

        var filtro = new FiltroDeRolagens(
            desde,
            CampanhaId: campanhaId,
            FichaId: request.CharacterId,
            AutorId: ehMestre ? request.UserId : userId,
            Livre: request.Livre,
            Teste: string.IsNullOrWhiteSpace(request.Teste) ? null : request.Teste.Trim(),
            Ate: ate);
        return await PaginaAsync(filtro, request.Cursor, request.LimiteEfetivo, userId, mestreId, cancellationToken);
    }

    /// <summary>
    /// Call of Cthulhu, depois de rolar: quem rolou gasta pontos de Sorte para baixar o resultado 1 para 1 (regra
    /// opcional <see cref="OpcoesDeRegras.GastarSorte"/>, das Regras da mesa: desligada, 409). Só num teste de perícia ou característica com valor, que
    /// não é crítico nem desastre, não foi forçado nem é a forçada, e uma vez por rolagem. O nível muda para todos (e no
    /// card do pedido); a Sorte da ficha quem baixa é o front, que é dono das contas. Avisa com o RollUpdated.
    /// </summary>
    public async Task<Resultado<RolagemResponse>> GastarSorteAsync(
        Guid userId, Guid campanhaId, Guid rolagemId, GastarSorteRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        var mesaUsaSorte = acesso.Valor.OpcoesDeRegras.TemRegra(OpcoesDeRegras.GastarSorte);
        Erro? erro = null;
        Rolagem? rolagem = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                rolagem = await rolagens.ParaAlterarAsync(rolagemId, cancellationToken);
                if (rolagem is null || rolagem.CampaignId != campanhaId || rolagem.CreatedAt < Desde())
                {
                    erro = ErrosDeRolagem.NaoEncontrada;
                    return;
                }

                if (rolagem.UserId != userId)
                {
                    erro = RespostasDasRolagens.PodeVerOsValores(rolagem, userId, mestreId)
                        ? ErrosDeRolagem.NaoDaParaGastarSorte("Só quem rolou gasta Sorte na própria rolagem.")
                        : ErrosDeRolagem.NaoEncontrada;
                    return;
                }

                var teste = LerTeste(rolagem);
                var motivo = !mesaUsaSorte
                    ? "A mesa não usa a regra de gastar Sorte."
                    : teste is not { Alvo: { } alvo, Nivel: { } nivel }
                    ? "Só dá para gastar Sorte num teste de perícia ou característica com valor."
                    : RegrasDeRolagem.TestesSemForcarNemSorte.Contains(teste.Tipo)
                        ? "Não se gasta Sorte em teste de Sorte nem de Sanidade."
                        : teste.Forcada == true || teste.ForcadaPor is not null
                            ? "Não se gasta Sorte num teste forçado."
                            : teste.SorteGasta is not null
                                ? "Esta rolagem já teve Sorte gasta."
                                : nivel is NivelDeSucesso.Critico or NivelDeSucesso.Desastre
                                    ? "Crítico e desastre não mudam com Sorte."
                                    : request.Pontos >= rolagem.Total
                                        ? $"O resultado é {rolagem.Total}: gaste no máximo {rolagem.Total - 1} pontos."
                                        : null;
                if (motivo is not null)
                {
                    erro = ErrosDeRolagem.NaoDaParaGastarSorte(motivo);
                    return;
                }

                var novo = teste! with
                {
                    SorteGasta = request.Pontos,
                    NivelAntesDaSorte = teste.Nivel,
                    Nivel = NivelDeSucesso.ComSorte(rolagem.Total, teste.Alvo!.Value, request.Pontos),
                };
                rolagem.TrocarTeste(JsonSerializer.Serialize(novo, RegrasDeRolagem.Json));
                await rolagens.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        var completa = await AvisarAlteradaAsync(rolagem!, mestreId, cancellationToken);
        if (rolagem!.PedidoId is { } pedidoId && await rolagens.PedidoAsync(pedidoId, cancellationToken) is { } pedido)
        {
            await eventosDaBandeja.PedidoMudouAsync(campanhaId, mestreId, await rolagens.GuardadoAsync(pedido, cancellationToken), cancellationToken);
        }

        return completa;
    }

    /// <summary>
    /// Fabula Ultima, invocar um Trait: quem rolou o Check rola de novo um ou os dois dados, quantas vezes quiser (a ficha
    /// desconta 1 Fabula Point por vez). Cada vez é uma rolagem nova, ligada à anterior, com a mesma fórmula, a mesma
    /// Difficulty Level, a mesma visibilidade e o Bond já invocado; a anterior fica no histórico, marcada. Não vale depois
    /// de um Fumble nem numa rolagem já substituída. Segue o modo da bandeja como o forçar, e toma o lugar da anterior na
    /// resposta ao pedido.
    /// </summary>
    public async Task<Resultado<RolagemCriadaResponse>> InvocarTraitAsync(
        Guid userId, Guid campanhaId, Guid rolagemId, InvocarTraitRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        var mestreId = campanha.OwnerId;
        Erro? erro = null;
        Rolagem? anterior = null;
        Rolagem? nova = null;
        PedidoDeTeste? pedido = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                anterior = await rolagens.ParaAlterarAsync(rolagemId, cancellationToken);
                erro = ErroAoInvocar(anterior, campanhaId, userId, mestreId);
                if (erro is not null)
                {
                    return;
                }

                if (anterior!.PedidoId is { } pedidoId)
                {
                    pedido = await rolagens.PedidoParaAlterarAsync(pedidoId, cancellationToken);
                }
                else if (userId != mestreId && campanha.ModoBandeja != ModoDaBandeja.Livre)
                {
                    erro = campanha.ModoBandeja == ModoDaBandeja.Pausada ? ErrosDaBandeja.BandejaPausada : ErrosDaBandeja.ForaDoPedido;
                    return;
                }

                var teste = LerTeste(anterior)!;
                var antes = ValoresDosDados(anterior);
                var rolada = FormulaDeDados.Interpretar(anterior.FormulaFinal, ModoDaRolagem.Normal).Valor!
                    .Rolar(new CheckDoFabulaUltima.DadosRefeitos(antes, request.Dados.ToHashSet(), dados)).Valor!;
                var total = rolada.Total + (teste.Bond?.Forca ?? 0);
                var novoTeste = CheckDoFabulaUltima.ComResultado(
                    teste with
                    {
                        Trait = new TraitInvocadoResponse(request.Trait, TextoOuNulo(request.Nome), [.. request.Dados.Order()]),
                        RefeitaDe = anterior.Id,
                        Oportunidade = null,
                    },
                    CheckDoFabulaUltima.Valores(rolada),
                    total,
                    DefesaEscondida(campanha, teste),
                    MagicasEscondidas(campanha, teste));

                nova = Rolagem.Criar(
                    campanhaId,
                    userId,
                    anterior.CharacterId,
                    anterior.PersonagemNome,
                    OrigemDaRolagem.Ficha,
                    anterior.Descricao,
                    anterior.Formula,
                    anterior.FormulaFinal,
                    ModoDaRolagem.Normal,
                    anterior.Revelada ? VisibilidadeDaRolagem.Publica : anterior.Visibilidade,
                    JsonSerializer.Serialize(novoTeste, RegrasDeRolagem.Json),
                    anterior.PedidoId,
                    JsonSerializer.Serialize(MarcarRefeitos(rolada.Resultados, antes, request.Dados), RegrasDeRolagem.Json),
                    total,
                    relogio.GetUtcNow());
                await rolagens.AdicionarAsync(nova, cancellationToken);
                anterior.TrocarTeste(JsonSerializer.Serialize(teste with { RefeitaPor = nova.Id }, RegrasDeRolagem.Json));
                pedido?.TrocarResposta(userId, anterior.Id, nova.Id);
                await rolagens.SalvarAlteracoesAsync(cancellationToken);
                await estatisticas.ContarAsync(nova, campanha.SystemId, cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        var guardada = new RolagemGuardada(nova!, await rolagens.PessoaAsync(nova!.CampaignId, userId, cancellationToken));
        var corDoDado = guardada.Autor.CorDoDado;
        var completa = new RolagemCriadaResponse(respostas.Rolagem(guardada, completa: true), corDoDado);
        var paraABandeja = nova!.Visibilidade == VisibilidadeDaRolagem.Publica
            ? completa
            : new RolagemCriadaResponse(respostas.Rolagem(guardada, completa: false), corDoDado);
        var paraOMestre = RespostasDasRolagens.PodeVerOsValores(nova, mestreId, mestreId) ? completa : paraABandeja;
        await eventos.RolagemCriadaAsync(campanhaId, userId, mestreId, completa, paraOMestre, paraABandeja, cancellationToken);
        await AvisarAlteradaAsync(anterior!, mestreId, cancellationToken);
        if (pedido is not null)
        {
            await eventosDaBandeja.PedidoMudouAsync(campanhaId, mestreId, await rolagens.GuardadoAsync(pedido, cancellationToken), cancellationToken);
        }

        return completa;
    }

    /// <summary>
    /// Fabula Ultima, invocar um Bond: quem rolou o Check soma a força do Bond ao total, uma vez por Check (contando as
    /// rolagens refeitas com um Trait). Não vale depois de um Fumble, que falha de qualquer jeito. O total e o "passou"
    /// mudam para todos (RollUpdated); o Fabula Point quem desconta é a ficha.
    /// </summary>
    public async Task<Resultado<RolagemResponse>> InvocarBondAsync(
        Guid userId, Guid campanhaId, Guid rolagemId, InvocarBondRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        var mestreId = campanha.OwnerId;
        Erro? erro = null;
        Rolagem? rolagem = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                rolagem = await rolagens.ParaAlterarAsync(rolagemId, cancellationToken);
                erro = ErroAoInvocar(rolagem, campanhaId, userId, mestreId);
                if (erro is not null)
                {
                    return;
                }

                var teste = LerTeste(rolagem!)!;
                if (teste.Bond is not null)
                {
                    erro = ErrosDeRolagem.NaoDaParaInvocar("Só um Laço por teste.");
                    return;
                }

                rolagem!.SomarAoTotal(request.Forca);
                var novo = CheckDoFabulaUltima.ComResultado(
                    teste with { Bond = new BondInvocadoResponse(TextoOuNulo(request.Nome), request.Forca) },
                    ValoresDosDados(rolagem),
                    rolagem.Total,
                    DefesaEscondida(campanha, teste),
                    MagicasEscondidas(campanha, teste));
                rolagem.TrocarTeste(JsonSerializer.Serialize(novo, RegrasDeRolagem.Json));
                await rolagens.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        var completa = await AvisarAlteradaAsync(rolagem!, mestreId, cancellationToken);
        if (rolagem!.PedidoId is { } pedidoId && await rolagens.PedidoAsync(pedidoId, cancellationToken) is { } pedido)
        {
            await eventosDaBandeja.PedidoMudouAsync(campanhaId, mestreId, await rolagens.GuardadoAsync(pedido, cancellationToken), cancellationToken);
        }

        return completa;
    }

    /// <summary>
    /// Fabula Ultima, Critical Success: quem rolou anota a Opportunity escolhida (p. 41). Pode trocar enquanto o Check
    /// for o mais recente (não rolado de novo com um Trait). Todos veem no histórico (RollUpdated).
    /// </summary>
    public async Task<Resultado<RolagemResponse>> AnotarOportunidadeAsync(
        Guid userId, Guid campanhaId, Guid rolagemId, AnotarOportunidadeRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        var mestreId = campanha.OwnerId;
        Erro? erro = null;
        Rolagem? rolagem = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                rolagem = await rolagens.ParaAlterarAsync(rolagemId, cancellationToken);
                if (rolagem is null || rolagem.CampaignId != campanhaId || rolagem.CreatedAt < Desde())
                {
                    erro = ErrosDeRolagem.NaoEncontrada;
                    return;
                }

                if (rolagem.UserId != userId)
                {
                    erro = RespostasDasRolagens.PodeVerOsValores(rolagem, userId, mestreId)
                        ? ErrosDeRolagem.NaoDaParaAnotarOportunidade("Só quem rolou anota a oportunidade.")
                        : ErrosDeRolagem.NaoEncontrada;
                    return;
                }

                var teste = LerTeste(rolagem);
                var motivo = teste?.Atributos is null
                    ? "Só um teste do Fabula Ultima tem oportunidade."
                    : teste.Critical != true
                        ? "Só o sucesso crítico dá uma oportunidade."
                        : teste.RefeitaPor is not null
                            ? "Este teste já foi rolado de novo. Use a rolagem mais recente."
                            : null;
                if (motivo is not null)
                {
                    erro = ErrosDeRolagem.NaoDaParaAnotarOportunidade(motivo);
                    return;
                }

                var novo = teste! with { Oportunidade = new OportunidadeEscolhidaResponse(request.Escolha, TextoOuNulo(request.Nota)) };
                rolagem.TrocarTeste(JsonSerializer.Serialize(novo, RegrasDeRolagem.Json));
                await rolagens.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        return await AvisarAlteradaAsync(rolagem!, mestreId, cancellationToken);
    }

    /// <summary>
    /// Fabula Ultima, Estudar um NPC (passo 18): o que o resultado de uma rolagem de Estudo libera da ficha do NPC (faixas
    /// 7+, 10+ e 13+, p. 319). Só quem rolou e o mestre leem; a ficha do NPC em si continua sendo só do mestre. O NPC
    /// que sumiu da campanha dá 404.
    /// </summary>
    public async Task<Resultado<JsonElement>> EstudoAsync(
        Guid userId, Guid campanhaId, Guid rolagemId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        Rolagem? rolagem = null;
        await transacao.ExecutarAsync(
            async () => rolagem = await rolagens.ParaAlterarAsync(rolagemId, cancellationToken),
            cancellationToken);
        if (rolagem is null || rolagem.CampaignId != campanhaId || rolagem.CreatedAt < Desde()
            || !RespostasDasRolagens.PodeVerOsValores(rolagem, userId, mestreId))
        {
            return ErrosDeRolagem.NaoEncontrada;
        }

        if (LerTeste(rolagem)?.Estudo is not { } estudo
            || await rolagens.FichaAsync(estudo.NpcId, cancellationToken) is not { } npc
            || npc.CampanhaId != campanhaId)
        {
            return ErrosDeRolagem.NaoEncontrada;
        }

        return JsonSerializer.SerializeToElement(EstudoDeNpc.Revelar(npc.Id, npc.Nome, npc.Dados, estudo.Faixa));
    }

    /// <summary>
    /// O que vale para o Trait e para o Bond: um Check do Fabula Ultima desta campanha, dos últimos 7 dias, de quem
    /// invoca, feito com uma ficha, que não é Fumble nem foi substituído por outra rolagem.
    /// </summary>
    private Erro? ErroAoInvocar(Rolagem? rolagem, Guid campanhaId, Guid userId, Guid mestreId)
    {
        if (rolagem is null || rolagem.CampaignId != campanhaId || rolagem.CreatedAt < Desde())
        {
            return ErrosDeRolagem.NaoEncontrada;
        }

        if (rolagem.UserId != userId)
        {
            return RespostasDasRolagens.PodeVerOsValores(rolagem, userId, mestreId)
                ? ErrosDeRolagem.NaoDaParaInvocar("Só quem rolou invoca Traços e Laços na própria rolagem.")
                : ErrosDeRolagem.NaoEncontrada;
        }

        var teste = LerTeste(rolagem);
        var motivo = teste?.Atributos is null || rolagem.CharacterId is null
            ? "Só dá para invocar num teste do Fabula Ultima feito com a ficha."
            : teste.Fumble == true
                ? "Depois de um Fumble não dá para invocar."
                : teste.RefeitaPor is not null
                    ? "Este teste já foi rolado de novo. Use a rolagem mais recente."
                    : null;
        return motivo is null ? null : ErrosDeRolagem.NaoDaParaInvocar(motivo);
    }

    /// <summary>
    /// Os valores dos dados gravados na rolagem, na ordem da fórmula.
    /// </summary>
    private static List<int> ValoresDosDados(Rolagem rolagem)
    {
        using var resultados = JsonDocument.Parse(rolagem.Resultados);
        return
        [
            .. resultados.RootElement.EnumerateArray()
                .Where(termo => termo.TryGetProperty("dice", out _))
                .SelectMany(termo => termo.GetProperty("dice").EnumerateArray())
                .Select(dado => dado.GetProperty("value").GetInt32()),
        ];
    }

    /// <summary>
    /// Marca como rerrolados os dados refeitos, com o valor de antes (cada termo do Check tem um dado só).
    /// </summary>
    private static IReadOnlyList<object> MarcarRefeitos(
        IReadOnlyList<object> resultados, IReadOnlyList<int> antes, IReadOnlyList<int> refeitos)
    {
        var marcados = new List<object>();
        var indice = 0;
        foreach (var termo in resultados)
        {
            if (termo is not TermoRolado rolado)
            {
                marcados.Add(termo);
                continue;
            }

            marcados.Add(refeitos.Contains(indice)
                ? rolado with { Dados = [rolado.Dados[0] with { Rerrolado = true, ValorAntes = antes[indice] }] }
                : rolado);
            indice++;
        }

        return marcados;
    }

    private static string? TextoOuNulo(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();

    /// <summary>
    /// O RollUpdated de uma rolagem que mudou depois de criada (Sorte gasta, ou forçada), com a mesma divisão do
    /// RollCreated: os valores só para quem pode vê-los. Devolve a versão completa.
    /// </summary>
    private async Task<RolagemResponse> AvisarAlteradaAsync(Rolagem rolagem, Guid mestreId, CancellationToken cancellationToken)
    {
        var guardada = new RolagemGuardada(rolagem, await rolagens.PessoaAsync(rolagem.CampaignId, rolagem.UserId, cancellationToken));
        var completa = respostas.Rolagem(guardada, completa: true);
        var paraABandeja = RespostasDasRolagens.PodeVerOsValores(rolagem, Guid.Empty, mestreId)
            ? completa
            : respostas.Rolagem(guardada, completa: false);
        var paraOMestre = RespostasDasRolagens.PodeVerOsValores(rolagem, mestreId, mestreId) ? completa : paraABandeja;
        await eventos.RolagemAlteradaAsync(rolagem.CampaignId, rolagem.UserId, mestreId, completa, paraOMestre, paraABandeja, cancellationToken);
        return completa;
    }

    /// <summary>
    /// Ataque contra um alvo de Defense escondida: a Defense dele agora (a Magic Defense, com arma Magical; null se ele
    /// saiu da lista ou não é o caso).
    /// </summary>
    private static int? DefesaEscondida(Campanha campanha, TesteDaRolagemResponse teste) =>
        teste.AlvoDoAtaque is { Escondida: true } alvo && RegrasDosAlvos.Achar(campanha, alvo.Id) is { } atual
            ? RegrasDosAlvos.DefesaContra(atual, teste.Arma?.Magica == true)
            : null;

    /// <summary>
    /// Feitiço com alvos escondidos: a Magic Defense de cada um agora (os que saíram da lista ficam de fora).
    /// </summary>
    private static Dictionary<Guid, int>? MagicasEscondidas(Campanha campanha, TesteDaRolagemResponse teste) =>
        teste.AlvosDoFeitico is { } alvos
            ? MagicasEscondidas([.. alvos.Where(a => a.Escondida).Select(a => RegrasDosAlvos.Achar(campanha, a.Id)).OfType<AlvoDoConflito>()])
            : null;

    private static Dictionary<Guid, int>? MagicasEscondidas(IEnumerable<AlvoDoConflito>? alvos) =>
        alvos?
            .Where(a => a.Escondida && a.DefesaMagica is not null)
            .ToDictionary(a => a.Id, a => a.DefesaMagica!.Value);

    private static TesteDaRolagemResponse? LerTeste(Rolagem rolagem) =>
        rolagem.Teste is null ? null : JsonSerializer.Deserialize<TesteDaRolagemResponse>(rolagem.Teste, RegrasDeRolagem.Json);

    /// <summary>
    /// O teste como vai ser gravado. Com valor (Call of Cthulhu), a fórmula precisa ser um 1d100 sozinho, e o nível de
    /// sucesso sai do d100 que ficou (o mesmo cálculo do front).
    /// </summary>
    private static Resultado<TesteDaRolagemResponse?> TesteComNivel(
        RolarRequest request, FormulaRolada rolada, IDados dados, AlvoDoConflito? alvoDoAtaque, IReadOnlyList<AlvoDoConflito>? alvosDoFeitico)
    {
        if (request.Teste is not { } enviado)
        {
            return (TesteDaRolagemResponse?)null;
        }

        var teste = new TesteDaRolagemResponse(enviado.Tipo.Trim(), enviado.Chave.Trim());
        if (enviado.Atributos is { } atributos)
        {
            var magica = enviado.Arma?.Magica == true;
            // Contra um alvo do conflito, a Defense dele é a Difficulty Level; escondida, ela não fica gravada.
            return CheckDoFabulaUltima.ComResultado(
                teste with
                {
                    Atributos = atributos,
                    DificuldadeNumerica = alvoDoAtaque is null
                        ? enviado.DificuldadeNumerica
                        : alvoDoAtaque.Escondida ? null : RegrasDosAlvos.DefesaContra(alvoDoAtaque, magica),
                    BondComOLider = enviado.BondComOLider,
                    Arma = enviado.Arma is { } arma
                        ? new ArmaDoAtaqueResponse(
                            arma.Nome.Trim(), arma.Dano, arma.TipoDeDano, 0, magica ? true : null,
                            arma.SemHighRoll == true ? true : null, arma.SemTipo == true ? true : null)
                        : null,
                    AlvoDoAtaque = alvoDoAtaque is null ? null : new AlvoDoAtaqueResponse(alvoDoAtaque.Id, alvoDoAtaque.Nome, alvoDoAtaque.Escondida),
                    Feitico = enviado.Feitico is { } feitico
                        ? new FeiticoDoCheckResponse(feitico.Nome.Trim(), feitico.Dano, feitico.TipoDeDano)
                        : null,
                    // Escondida, a Magic Defense não fica gravada (só o "atingido").
                    AlvosDoFeitico = alvosDoFeitico?
                        .Select(a => new AlvoDoFeiticoResponse(a.Id, a.Nome, a.Escondida, a.Escondida ? null : a.DefesaMagica, false))
                        .ToList(),
                },
                CheckDoFabulaUltima.Valores(rolada),
                rolada.Total,
                alvoDoAtaque is null ? null : RegrasDosAlvos.DefesaContra(alvoDoAtaque, magica),
                MagicasEscondidas(alvosDoFeitico));
        }

        if (enviado.Alvo is not { } alvo)
        {
            return teste;
        }

        if (rolada.Resultados is not [TermoRolado { Lados: 100 } d100])
        {
            return ErrosDeRolagem.AlvoSoNoD100;
        }

        var segundo = enviado.Segundo is { } s
            ? new SegundoTesteResponse(s.Tipo.Trim(), s.Chave.Trim(), s.Rotulo.Trim(), s.Alvo, NivelDeSucesso.Calcular(d100.Subtotal, s.Alvo))
            : null;
        var nivel = NivelDeSucesso.Calcular(d100.Subtotal, alvo);

        // Teste de Sanidade com a perda: o servidor rola o lado do nível (e o teste de INT, se perdeu 5 ou mais).
        var perda = enviado.PerdaDeSanidade is { } texto ? PerdaDeSanidade.Rolar(texto, nivel, enviado.AlvoDeInt, dados) : null;
        return teste with { Alvo = alvo, Nivel = nivel, Segundo = segundo, Perda = perda, Dificuldade = enviado.Dificuldade };
    }

    /// <summary>
    /// Forçar (Call of Cthulhu): a rolagem original é de quem força, desta campanha e dos últimos 7 dias, da mesma ficha e
    /// do mesmo teste; fracassou (não desastre); não é Sorte nem Sanidade; não foi forçada, não é forçada e não teve Sorte
    /// gasta; e não responde a um teste oposto.
    /// </summary>
    private async Task<Erro?> ErroAoForcarAsync(
        Rolagem? original, Guid campanhaId, Guid userId, Guid fichaId, TesteDaRolagemResponse teste, CancellationToken cancellationToken)
    {
        if (original is null || original.CampaignId != campanhaId || original.CreatedAt < Desde() || original.UserId != userId)
        {
            return ErrosDeRolagem.NaoEncontrada;
        }

        var antes = LerTeste(original);
        string? motivo = antes is not { Nivel: { } nivel }
            ? "Só um teste com valor pode ser forçado."
            : original.CharacterId != fichaId || antes.Tipo != teste.Tipo || antes.Chave != teste.Chave
                ? "A rolagem forçada precisa ser da mesma ficha e do mesmo teste."
                : RegrasDeRolagem.TestesSemForcar.Contains(antes.Tipo)
                    ? "Testes de Sorte, de Sanidade e de combate não se forçam."
                    : antes.Forcada == true
                        ? "Um teste forçado não se força de novo."
                        : antes.ForcadaPor is not null
                            ? "Este teste já foi forçado."
                            : antes.SorteGasta is not null
                                ? "Quem gastou Sorte não força o mesmo teste."
                                : nivel == NivelDeSucesso.Desastre
                                    ? "Um desastre não se força."
                                    : nivel != NivelDeSucesso.Fracasso
                                        ? "Só um fracasso se força."
                                        : null;
        if (motivo is null && original.PedidoId is { } pedidoId && await rolagens.PedidoAsync(pedidoId, cancellationToken) is { } pedido
            && JsonSerializer.Deserialize<TesteDoPedidoResponse>(pedido.Teste, RegrasDeRolagem.Json)!.Oposto is not null)
        {
            motivo = "Teste oposto não se força.";
        }

        return motivo is null ? null : ErrosDeRolagem.NaoDaParaForcar(motivo);
    }

    /// <summary>
    /// A resposta a um pedido: aberto, desta campanha, com quem rola chamado e ainda sem rolagem, e do mesmo teste.
    /// </summary>
    private static Erro? ErroNaResposta(
        PedidoDeTeste? pedido, Guid campanhaId, Guid userId, TesteDaRolagemResponse? teste, string formulaFinal)
    {
        if (pedido is null || pedido.CampaignId != campanhaId)
        {
            return ErrosDaBandeja.PedidoNaoEncontrado;
        }

        if (!pedido.Aberto)
        {
            return ErrosDaBandeja.PedidoEncerrado;
        }

        var chamado = pedido.Chamados.FirstOrDefault(c => c.UserId == userId);
        if (chamado is null)
        {
            return ErrosDaBandeja.NaoChamado;
        }

        if (chamado.Rolou)
        {
            return ErrosDaBandeja.JaRolou;
        }

        var doPedido = JsonSerializer.Deserialize<TesteDoPedidoResponse>(pedido.Teste, RegrasDeRolagem.Json)!;

        // No teste oposto, o lado de lá rola o teste dele.
        var (tipo, chave) = doPedido.Oposto is { } oposto && oposto.UserId == userId
            ? (oposto.Tipo, oposto.Chave)
            : (doPedido.Tipo, doPedido.Chave);
        // No combate, cada lado escolhe com o que rola: o atacante, uma perícia de luta ou um ataque com arma; o defensor,
        // Esquivar ou contra-atacar. Vale qualquer perícia ou ataque com valor (o front oferece só os que cabem).
        if (doPedido.Combate is not null)
        {
            return teste is { Tipo: "skill" or "attack", Alvo: not null } ? null : ErrosDaBandeja.TesteDiferente;
        }

        if (teste is null || teste.Tipo != tipo || teste.Chave != chave)
        {
            return ErrosDaBandeja.TesteDiferente;
        }

        // Dados livres: a chave é a fórmula, e a rolagem precisa ser dela (sem vantagem nem dados de bônus).
        if (tipo == RegrasDaBandeja.TipoLivre)
        {
            return formulaFinal == chave ? null : ErrosDaBandeja.TesteDiferente;
        }

        // Fabula Ultima: a Difficulty Level da resposta é a do pedido (Open e Opposed, nenhuma). No Group Check, o apoio
        // rola contra 10 e pode levar o Bond com o líder; o líder rola sem ela (o card soma os apoios e compara) e só
        // depois de todos os apoios.
        if (doPedido.Tipo == CheckDoFabulaUltima.Tipo)
        {
            var lider = doPedido.Grupo?.LiderId;
            var apoio = lider is { } id && id != userId;
            var dl = apoio ? CheckDoFabulaUltima.DificuldadeDoApoio : lider is null ? doPedido.DificuldadeNumerica : null;
            if (teste.DificuldadeNumerica != dl || (teste.BondComOLider is not null && !apoio))
            {
                return ErrosDaBandeja.TesteDiferente;
            }

            return lider == userId && pedido.Chamados.Any(c => c.UserId != userId && !c.Rolou) ? ErrosDaBandeja.LiderEspera : null;
        }

        // Teste de Sanidade pedido com a perda: a resposta rola a mesma perda.
        if (doPedido.PerdaDeSanidade is { } perda && teste.Perda?.Formula != perda)
        {
            return ErrosDaBandeja.TesteDiferente;
        }

        // No combinado, a mesma rolagem vale para a segunda perícia pedida.
        return doPedido.Segundo is { } segundo && (teste.Segundo is null || teste.Segundo.Tipo != segundo.Tipo || teste.Segundo.Chave != segundo.Chave)
            ? ErrosDaBandeja.TesteDiferente
            : null;
    }

    private async Task<PaginaDeRolagensResponse> PaginaAsync(
        FiltroDeRolagens filtro, string? cursor, int limite, Guid userId, Guid mestreId, CancellationToken cancellationToken)
    {
        var apos = string.IsNullOrEmpty(cursor) ? null : CursorDeRolagens.Decodificar(cursor);

        // Uma a mais para saber se há próxima página.
        var encontradas = await rolagens.ListarAsync(filtro, apos, limite + 1, cancellationToken);
        var pagina = encontradas.Take(limite).ToList();
        var proximo = encontradas.Count > limite
            ? new CursorDeRolagens(pagina[^1].Rolagem.CreatedAt, pagina[^1].Rolagem.Id).Codificar()
            : null;

        return new PaginaDeRolagensResponse(
            [.. pagina.Select(r => respostas.Rolagem(r, RespostasDasRolagens.PodeVerOsValores(r.Rolagem, userId, mestreId)))], proximo);
    }

    private DateTimeOffset Desde() => relogio.GetUtcNow() - RegrasDeRolagem.Retencao;

    /// <summary>
    /// Meia-noite do dia no fuso da agenda, em UTC. Se a meia-noite cair no buraco do horário de verão, vale a primeira
    /// hora que existe.
    /// </summary>
    private DateTimeOffset InicioDoDia(DateOnly dia)
    {
        var fuso = agenda.Fuso();
        var meiaNoite = dia.ToDateTime(TimeOnly.MinValue);
        while (fuso.IsInvalidTime(meiaNoite))
        {
            meiaNoite = meiaNoite.AddMinutes(30);
        }

        return new DateTimeOffset(TimeZoneInfo.ConvertTimeToUtc(meiaNoite, fuso), TimeSpan.Zero);
    }

    private static EstudoDaRolagemResponse EstudoComOmnidex(FichaParaRolar npc, FichaParaRolar? quemEstuda, int total, bool fumble)
    {
        var omnidex = quemEstuda is not null && EstudoDeNpc.TemOmnidex(quemEstuda.Dados);
        return new EstudoDaRolagemResponse(npc.Id, npc.Nome, EstudoDeNpc.Faixa(total, fumble, omnidex), omnidex);
    }
}
