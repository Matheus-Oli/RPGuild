using System.Text.Json;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Application.Sessoes;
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

        if (request.PedidoId is not null)
        {
            if (ficha is null)
            {
                return ErrosDaBandeja.PedidoSemFicha;
            }

            if (visibilidade == VisibilidadeDaRolagem.OcultaMestre)
            {
                return ErrosDaBandeja.PedidoSoPublica;
            }
        }
        else if (userId != mestreId && campanha.ModoBandeja != ModoDaBandeja.Livre)
        {
            return campanha.ModoBandeja == ModoDaBandeja.Pausada ? ErrosDaBandeja.BandejaPausada : ErrosDaBandeja.ForaDoPedido;
        }

        var formula = FormulaDeDados.Interpretar(request.Formula, modo);
        if (!formula.Sucesso)
        {
            return formula.Erro!;
        }

        var rolada = formula.Valor!.Rolar(dados);
        if (!rolada.Sucesso)
        {
            return rolada.Erro!;
        }

        var teste = request.Teste is { } enviado ? new TesteDaRolagemResponse(enviado.Tipo.Trim(), enviado.Chave.Trim()) : null;

        Erro? erro = null;
        Rolagem? rolagem = null;
        PedidoDeTeste? pedido = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                if (request.PedidoId is { } pedidoId)
                {
                    pedido = await rolagens.PedidoParaAlterarAsync(pedidoId, cancellationToken);
                    erro = ErroNaResposta(pedido, campanhaId, userId, teste);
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
                    teste is null ? null : JsonSerializer.Serialize(teste, RegrasDeRolagem.Json),
                    pedido?.Id,
                    JsonSerializer.Serialize(rolada.Valor!.Resultados, RegrasDeRolagem.Json),
                    rolada.Valor.Total,
                    agora);
                await rolagens.AdicionarAsync(rolagem, cancellationToken);
                pedido?.Responder(userId, rolagem.Id, agora);
                await rolagens.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        var guardada = new RolagemGuardada(rolagem!, await rolagens.PessoaAsync(userId, cancellationToken));
        var corDoDado = guardada.Autor.CorDoDado;
        var completa = new RolagemCriadaResponse(respostas.Rolagem(guardada, completa: true), corDoDado);
        var paraABandeja = visibilidade == VisibilidadeDaRolagem.Publica
            ? completa
            : new RolagemCriadaResponse(respostas.Rolagem(guardada, completa: false), corDoDado);
        var paraOMestre = RespostasDasRolagens.PodeVerOsValores(rolagem!, mestreId, mestreId) ? completa : paraABandeja;
        await eventos.RolagemCriadaAsync(campanhaId, userId, mestreId, completa, paraOMestre, paraABandeja, cancellationToken);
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
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        var revelada = respostas.Rolagem(new RolagemGuardada(rolagem!, await rolagens.PessoaAsync(userId, cancellationToken)), completa: true);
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
    /// A resposta a um pedido: aberto, desta campanha, com quem rola chamado e ainda sem rolagem, e do mesmo teste.
    /// </summary>
    private static Erro? ErroNaResposta(PedidoDeTeste? pedido, Guid campanhaId, Guid userId, TesteDaRolagemResponse? teste)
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
        return teste is not null && teste.Tipo == doPedido.Tipo && teste.Chave == doPedido.Chave ? null : ErrosDaBandeja.TesteDiferente;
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
}
