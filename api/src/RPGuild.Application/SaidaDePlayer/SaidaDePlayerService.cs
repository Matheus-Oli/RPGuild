using Microsoft.Extensions.Logging;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Conversas;
using RPGuild.Application.Documentos;
using RPGuild.Application.Fichas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Rolagens;
using RPGuild.Application.Sessoes;
using RPGuild.Application.Uploads;
using RPGuild.Application.Voz;
using RPGuild.Domain.Documentos;
using RPGuild.Domain.Fichas;
using RPGuild.Domain.SaidaDePlayer;

namespace RPGuild.Application.SaidaDePlayer;

/// <summary>
/// Saída de player: o jogador pede para sair (e pode cancelar), o mestre recusa ou remove. Só o mestre remove, com ou
/// sem pedido, decidindo ficha a ficha; a remoção é uma transação só. Enquanto o pedido está pendente, o jogador
/// continua na campanha normalmente.
/// </summary>
public sealed class SaidaDePlayerService(
    ISaidaRepository saidas,
    ICampanhaRepository campanhas,
    AcessoACampanha acessos,
    IFichaRepository fichas,
    ILayoutDaFichaRepository layouts,
    IDocumentoRepository documentos,
    ImagensDosDocumentos imagensDosDocumentos,
    SessaoService sessoes,
    ISessoesDaCampanha sessoesDaCampanha,
    ITransacao transacao,
    IStorageService storage,
    INotificador notificador,
    EventosDaSaida eventos,
    EventosDaCampanha eventosDaCampanha,
    ChatDaCampanha chat,
    ChamadaService chamadas,
    EventosDaFicha eventosDaFicha,
    EventosDosDocumentos eventosDosDocumentos,
    PedidoDeTesteService pedidosDeTeste,
    IPresencaNaBandeja presencaNaBandeja,
    EventosDaBandeja eventosDaBandeja,
    TimeProvider relogio,
    ILogger<SaidaDePlayerService> logger)
{
    /// <summary>
    /// Só jogador (o mestre recebe 403), com um pendente por campanha (409). Depois de gravar, o mestre recebe o aviso
    /// nº 14, e o mestre e o jogador, o LeaveRequestChanged "created". O request já chega validado.
    /// </summary>
    public async Task<Resultado<PedidoDeSaidaResponse>> PedirAsync(
        Guid userId, Guid campanhaId, PedirSaidaRequest? request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        if (campanha.OwnerId == userId)
        {
            return ErrosDeSaida.SoOJogador;
        }

        if (await saidas.PendenteAsync(campanhaId, userId, cancellationToken) is not null)
        {
            return ErrosDeSaida.PedidoJaPendente;
        }

        var pedido = PedidoDeSaida.Criar(campanhaId, userId, RegrasDeSaida.TextoOpcional(request?.Mensagem), relogio.GetUtcNow());
        await saidas.AdicionarAsync(pedido, cancellationToken);
        try
        {
            await saidas.SalvarAlteracoesAsync(cancellationToken);
        }
        catch (PedidoDeSaidaPendenteJaExisteException)
        {
            // Outro pedido do mesmo jogador entrou ao mesmo tempo.
            return ErrosDeSaida.PedidoJaPendente;
        }

        var guardada = await RecarregarAsync(campanhaId, cancellationToken);
        if (guardada.Jogadores.SingleOrDefault(j => j.Pessoa.Id == userId) is { } jogador)
        {
            await notificador.NotificarAsync(
                campanha.OwnerId,
                new SaidaSolicitada(pedido.Id, campanha.Id, campanha.Nome, userId, jogador.Pessoa.Nome, jogador.Pessoa.Nick, pedido.Mensagem),
                cancellationToken);
        }

        await eventos.PedidoMudouAsync(pedido, TiposDeMudancaDoPedido.Criado, cancellationToken);
        return new PedidoDeSaidaResponse(pedido.Id, pedido.Mensagem, pedido.CreatedAt);
    }

    /// <summary>
    /// Os pedidos pendentes da campanha, do mais antigo para o mais novo. Só o mestre.
    /// </summary>
    public async Task<Resultado<PedidoDeSaidaNaListaResponse[]>> ListarPendentesAsync(
        Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var pendentes = await saidas.ListarPendentesAsync(campanhaId, cancellationToken);
        return pendentes.Select(p => new PedidoDeSaidaNaListaResponse(p.Id, Pessoa(p.Jogador), p.Mensagem, p.CriadoEm)).ToArray();
    }

    /// <summary>
    /// Só o próprio jogador (o mestre recebe 403; outro jogador, 404), e só pendente (409). O mestre não recebe aviso,
    /// só o LeaveRequestChanged "canceled".
    /// </summary>
    public async Task<Resultado<Vazio>> CancelarAsync(Guid userId, Guid campanhaId, Guid pedidoId, CancellationToken cancellationToken)
    {
        var pedido = await PedidoDaCampanhaAsync(userId, campanhaId, pedidoId, cancellationToken);
        if (!pedido.Sucesso)
        {
            return pedido.Erro!;
        }

        var (campanha, encontrado) = pedido.Valor;
        if (campanha.OwnerId == userId)
        {
            return ErrosDeSaida.SoQuemPediu;
        }

        if (encontrado.UserId != userId)
        {
            return ErrosDeSaida.PedidoNaoEncontrado;
        }

        if (!encontrado.EstaPendente)
        {
            return ErrosDeSaida.PedidoNaoPendente;
        }

        encontrado.Cancelar(relogio.GetUtcNow());
        await saidas.SalvarAlteracoesAsync(cancellationToken);
        await eventos.PedidoMudouAsync(encontrado, TiposDeMudancaDoPedido.Cancelado, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Só o mestre, e só pendente (409). O jogador continua na campanha e recebe o aviso nº 15 (recusada, com o motivo,
    /// se houver), e os dois, o LeaveRequestChanged "declined". O request já chega validado.
    /// </summary>
    public async Task<Resultado<Vazio>> RecusarAsync(
        Guid userId, Guid campanhaId, Guid pedidoId, RecusarPedidoDeSaidaRequest? request, CancellationToken cancellationToken)
    {
        var pedido = await PedidoDaCampanhaAsync(userId, campanhaId, pedidoId, cancellationToken);
        if (!pedido.Sucesso)
        {
            return pedido.Erro!;
        }

        var (campanha, encontrado) = pedido.Valor;
        if (campanha.OwnerId != userId)
        {
            return ErrosDeCampanha.SoOMestre;
        }

        if (!encontrado.EstaPendente)
        {
            return ErrosDeSaida.PedidoNaoPendente;
        }

        encontrado.Recusar(RegrasDeSaida.TextoOpcional(request?.Motivo), relogio.GetUtcNow());
        await saidas.SalvarAlteracoesAsync(cancellationToken);

        await notificador.NotificarAsync(
            encontrado.UserId,
            new SaidaRespondida(encontrado.Id, campanha.Id, campanha.Nome, ResultadosDoPedido.Recusada, encontrado.MotivoRecusa),
            cancellationToken);
        await eventos.PedidoMudouAsync(encontrado, TiposDeMudancaDoPedido.Recusado, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// O que a remoção vai mexer, sem gravar nada. Só o mestre; o próprio mestre dá 400, e quem não é jogador, 404.
    /// </summary>
    public async Task<Resultado<PreviaDaRemocaoResponse>> PreviaAsync(
        Guid userId, Guid campanhaId, Guid jogadorId, CancellationToken cancellationToken)
    {
        var jogador = await JogadorParaRemoverAsync(userId, campanhaId, jogadorId, cancellationToken);
        if (!jogador.Sucesso)
        {
            return jogador.Erro!;
        }

        var pendente = await saidas.PendenteAsync(campanhaId, jogadorId, cancellationToken);
        var lista = await fichas.ListarDaCampanhaAsync(campanhaId, userId, jogadorId, cancellationToken);
        return new PreviaDaRemocaoResponse(
            Pessoa(jogador.Valor!.Jogador.Pessoa),
            pendente is null ? null : new PedidoDeSaidaResponse(pendente.Id, pendente.Mensagem, pendente.CreatedAt),
            [.. lista.Select(f => new FichaNaPreviaResponse(f.Id, f.Nome, Url(f.RetratoPath), f.AtualizadoEm, f.Pronta))],
            await documentos.ContarDoDonoAsync(campanhaId, jogadorId, cancellationToken),
            await sessoes.ContarFuturasDoConvidadoAsync(campanhaId, jogadorId, cancellationToken));
    }

    /// <summary>
    /// Só o mestre, com a decisão de cada ficha atual do jogador. Numa transação só: as fichas viram NPC ou são
    /// excluídas, os documentos dele são integrados (viram do mestre, privados, na pasta "Documentos - ex player {nick}")
    /// ou excluídos, as pastas dele somem, os layouts dele nas fichas da campanha somem, ele sai dos convites das sessões
    /// futuras, dos chamados do pedido de teste aberto (que encerra se não sobrar ninguém para rolar), da grade e da
    /// campanha, e o pedido pendente (se houver) fica aprovado. Depois de confirmar, os retratos das
    /// fichas excluídas e as imagens dos documentos excluídos (que nenhum outro documento usa) saem do storage, o jogador
    /// recebe o aviso nº 15 (aprovada) ou, sem pedido, o nº 16, e saem os eventos.
    /// O request já chega validado.
    /// </summary>
    public async Task<Resultado<Vazio>> RemoverAsync(
        Guid userId, Guid campanhaId, Guid jogadorId, RemoverJogadorRequest request, CancellationToken cancellationToken)
    {
        var para = await JogadorParaRemoverAsync(userId, campanhaId, jogadorId, cancellationToken);
        if (!para.Sucesso)
        {
            return para.Erro!;
        }

        var (guardada, jogador) = para.Valor!;
        var decisoes = request.Fichas!.ToDictionary(f => f.Id, f => f.Acao);
        var presenca = await PresencaAsync(campanhaId, jogadorId, cancellationToken);

        Erro? erro = null;
        SaidaFeita? feita = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                if (!await saidas.TravarJogadorAsync(campanhaId, jogadorId, cancellationToken))
                {
                    // Outra remoção do mesmo jogador terminou enquanto esta esperava.
                    erro = ErrosDeSaida.JogadorNaoEncontrado;
                    return;
                }

                var atuais = await fichas.DoDonoNaCampanhaAsync(campanhaId, jogadorId, cancellationToken);
                erro = await ErroNasFichasAsync(decisoes, atuais, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                feita = await TirarDaCampanhaAsync(guardada, jogador, atuais, decisoes, request.Docs!, cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await DepoisDaSaidaAsync(guardada, jogador, presenca, feita!, avisarOJogador: true, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Na exclusão da conta, dentro da transação dela: o jogador sai da campanha como numa remoção em que o mestre
    /// exclui todas as fichas e todos os documentos (o personagem pronto, que é do mestre, volta para ele). Devolve o que fazer depois de confirmar (o storage e os eventos,
    /// sem aviso para o jogador, que não existe mais). Se ele já não é jogador da campanha, não há o que fazer.
    /// </summary>
    public async Task<Func<CancellationToken, Task>> TirarNaExclusaoDaContaAsync(
        CampanhaGuardada guardada, Guid jogadorId, CancellationToken cancellationToken)
    {
        var campanhaId = guardada.Campanha.Id;
        if (guardada.Jogadores.SingleOrDefault(j => j.Pessoa.Id == jogadorId) is not { } jogador
            || !await saidas.TravarJogadorAsync(campanhaId, jogadorId, cancellationToken))
        {
            return _ => Task.CompletedTask;
        }

        var presenca = await PresencaAsync(campanhaId, jogadorId, cancellationToken);
        var atuais = await fichas.DoDonoNaCampanhaAsync(campanhaId, jogadorId, cancellationToken);
        var decisoes = atuais.ToDictionary(f => f.Id, f => f.Pronta ? AcoesDaFicha.Npc : AcoesDaFicha.Excluir);
        var feita = await TirarDaCampanhaAsync(guardada, jogador, atuais, decisoes, DestinosDosDocumentos.Excluir, cancellationToken);
        return depoisCancellationToken => DepoisDaSaidaAsync(guardada, jogador, presenca, feita, avisarOJogador: false, depoisCancellationToken);
    }

    // Dentro da transação, com a linha do jogador já travada e as decisões conferidas: as fichas viram NPC ou são
    // excluídas, os documentos são integrados ou excluídos, as pastas e os layouts dele somem, ele sai dos convites das
    // sessões futuras, dos chamados do pedido de teste aberto, da grade e da campanha, e o pedido pendente fica aprovado.
    private async Task<SaidaFeita> TirarDaCampanhaAsync(
        CampanhaGuardada guardada,
        JogadorGuardado jogador,
        IReadOnlyList<Ficha> atuais,
        IReadOnlyDictionary<Guid, string> decisoes,
        string destinoDosDocumentos,
        CancellationToken cancellationToken)
    {
        var campanha = guardada.Campanha;
        var jogadorId = jogador.Pessoa.Id;
        var agora = relogio.GetUtcNow();
        List<Ficha> excluidas = [];
        foreach (var ficha in atuais)
        {
            if (decisoes[ficha.Id] == AcoesDaFicha.Npc)
            {
                ficha.PassarParaOMestre(campanha.OwnerId, agora);
            }
            else
            {
                fichas.Remover(ficha);
                excluidas.Add(ficha);
            }
        }

        var docs = await TirarDocumentosAsync(campanha.Id, campanha.OwnerId, jogador.Pessoa, destinoDosDocumentos, agora, cancellationToken);
        await layouts.RemoverDoUsuarioNaCampanhaAsync(jogadorId, campanha.Id, cancellationToken);
        var depoisDasSessoes = await sessoes.TirarDasFuturasAsync(campanha.Id, jogadorId, cancellationToken);
        var depoisDoPedidoDeTeste = await pedidosDeTeste.TirarJogadorAsync(campanha.Id, campanha.OwnerId, jogadorId, cancellationToken);
        var foto = await saidas.TirarJogadorAsync(campanha.Id, jogadorId, cancellationToken);

        var pedido = await saidas.PendenteAsync(campanha.Id, jogadorId, cancellationToken);
        pedido?.Aprovar(agora);
        await saidas.SalvarAlteracoesAsync(cancellationToken);

        return new SaidaFeita(pedido, excluidas, destinoDosDocumentos, docs, depoisDasSessoes, depoisDoPedidoDeTeste, foto);
    }

    // Depois de confirmar: os retratos das fichas excluídas e as imagens dos documentos excluídos (que nenhum outro
    // documento usa) saem do storage, o jogador recebe o aviso nº 15 (aprovada) ou, sem pedido, o nº 16 (quando ele
    // ainda tem conta), e saem os eventos.
    private async Task DepoisDaSaidaAsync(
        CampanhaGuardada guardada,
        JogadorGuardado jogador,
        PresencaResponse presenca,
        SaidaFeita feita,
        bool avisarOJogador,
        CancellationToken cancellationToken)
    {
        var campanha = guardada.Campanha;
        var jogadorId = jogador.Pessoa.Id;
        foreach (var imagem in feita.Excluidas.Select(f => f.RetratoPath).Append(feita.Foto).OfType<string>())
        {
            await ApagarImagemAsync(imagem, cancellationToken);
        }

        await imagensDosDocumentos.ApagarSemUsoAsync(feita.Docs.Imagens, cancellationToken);

        if (avisarOJogador)
        {
            Aviso aviso = feita.Pedido is null
                ? new RemovidoDaCampanha(campanha.Id, campanha.Nome, guardada.Mestre.Nome)
                : new SaidaRespondida(feita.Pedido.Id, campanha.Id, campanha.Nome, ResultadosDoPedido.Aprovada, Motivo: null);
            await notificador.NotificarAsync(jogadorId, aviso, cancellationToken);
        }

        // O MemberChanged sai antes de tirar as conexões dele dos grupos: ele também recebe e fecha a campanha.
        await eventosDaCampanha.JogadorSaiuAsync(
            campanha.Id, MembroDaCampanhaResponse.De(jogador.Pessoa, PapeisNaCampanha.Jogador, jogador.EntrouEm, presenca, ultimaRolagem: null, Url), cancellationToken);
        await chat.AvisarMudancaAsync(campanha.Id, cancellationToken, saiu: jogadorId);
        await chamadas.RetirarAsync(campanha.Id, jogadorId, cancellationToken);
        if (feita.Pedido is not null)
        {
            await eventos.PedidoMudouAsync(feita.Pedido, TiposDeMudancaDoPedido.Aprovado, cancellationToken);
        }

        // As conexões dele saem também do grupo da bandeja; se ele estava com ela aberta, a lista muda.
        var estavaNaBandeja = presencaNaBandeja.EstaNaBandeja(campanha.Id, jogadorId);
        await eventos.TirarDosGruposAsync(campanha.Id, jogadorId, cancellationToken);
        if (estavaNaBandeja)
        {
            await eventosDaBandeja.PresencaMudouAsync(campanha.Id, cancellationToken);
        }

        await feita.DepoisDasSessoes(cancellationToken);
        await feita.DepoisDoPedidoDeTeste(cancellationToken);
        foreach (var ficha in feita.Excluidas)
        {
            await eventosDaFicha.FichaExcluidaNaSaidaAsync(ficha, campanha.OwnerId, cancellationToken);
        }

        await EmpurrarDocumentosAsync(campanha.Id, campanha.OwnerId, jogadorId, feita.DestinoDosDocumentos, feita.Docs, cancellationToken);
    }

    // A presença do jogador nas sessões que já passaram, para o membro do MemberChanged "left".
    private async Task<PresencaResponse> PresencaAsync(Guid campanhaId, Guid jogadorId, CancellationToken cancellationToken) =>
        (await sessoesDaCampanha.PresencasAsync(campanhaId, relogio.GetUtcNow(), cancellationToken)).GetValueOrDefault(jogadorId)
            ?? new PresencaResponse(Foi: 0, Total: 0);

    // Dentro da transação da remoção. Integrar: se ele tem documentos, nasce uma pasta do mestre na raiz (no fim do nível)
    // e todos vão direto para ela, na ordem da árvore dele, privados e fora do diário; as imagens ficam onde estão. Excluir:
    // os documentos somem, e as imagens deles ficam para apagar depois do commit. Nos dois casos as pastas dele somem, e ele
    // sai das listas de quem vê os documentos privados dos outros.
    private async Task<DocumentosNaSaida> TirarDocumentosAsync(
        Guid campanhaId, Guid mestreId, PessoaGuardada jogador, string destino, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        var dele = await documentos.DocumentosDoDonoAsync(campanhaId, jogador.Id, cancellationToken);
        List<DocumentoAfetado> afetados = [.. dele.Select(d => new DocumentoAfetado(d.Id, d.EhPublico, d.VisivelPara))];
        await documentos.PararDeCompartilharComAsync(campanhaId, jogador.Id, cancellationToken);
        if (destino == DestinosDosDocumentos.Excluir)
        {
            var imagens = dele.SelectMany(d => imagensDosDocumentos.Paths(d.Conteudo)).ToHashSet();
            await documentos.RemoverTudoDoDonoAsync(campanhaId, jogador.Id, cancellationToken);
            return new DocumentosNaSaida(null, afetados, imagens);
        }

        Pasta? pasta = null;
        if (dele.Count > 0)
        {
            var ordem = OrdemDaArvore.DeCimaParaBaixo(await documentos.PastasDoDonoAsync(campanhaId, jogador.Id, cancellationToken), dele);
            await documentos.TravarArvoreAsync(campanhaId, mestreId, cancellationToken);
            var posicao = await documentos.ProximaPosicaoAsync(campanhaId, mestreId, pastaId: null, cancellationToken);
            pasta = Pasta.Criar(campanhaId, mestreId, parentId: null, $"Documentos - ex player {jogador.Nick}", posicao, agora);
            await documentos.AdicionarAsync(pasta, cancellationToken);
            await documentos.SalvarAlteracoesAsync(cancellationToken);
            for (var i = 0; i < ordem.Count; i++)
            {
                ordem[i].PassarParaOMestre(mestreId, pasta.Id, i);
            }

            // Os documentos saem das pastas dele antes de elas serem apagadas (o cascade levaria junto).
            await documentos.SalvarAlteracoesAsync(cancellationToken);
        }

        await documentos.RemoverPastasDoDonoAsync(campanhaId, jogador.Id, cancellationToken);
        return new DocumentosNaSaida(pasta, afetados, new HashSet<string>());
    }

    // Depois do commit: a pasta nova do mestre e cada documento do jogador ("moved" ao integrar, "deleted" ao excluir).
    // O que era público vai para o grupo; o privado, só para o mestre e para quem o via (o jogador já saiu da campanha).
    private async Task EmpurrarDocumentosAsync(
        Guid campanhaId, Guid mestreId, Guid jogadorId, string destino, DocumentosNaSaida docs, CancellationToken cancellationToken)
    {
        if (docs.PastaDoMestre is { } pasta)
        {
            await eventosDosDocumentos.PastaAsync(pasta, mestreId, AcoesNoDocumento.Criado, cancellationToken);
        }

        var integrados = destino == DestinosDosDocumentos.Integrar;
        foreach (var (id, eraPublico, visivelPara) in docs.Afetados)
        {
            await eventosDosDocumentos.DocumentoNaSaidaAsync(
                campanhaId,
                integrados ? mestreId : jogadorId,
                id,
                eraPublico,
                visivelPara,
                mestreId,
                integrados ? AcoesNoDocumento.Movido : AcoesNoDocumento.Excluido,
                cancellationToken);
        }
    }

    // A lista precisa ter cada ficha atual do jogador exatamente uma vez (repetidas já deram 400 na validação). Uma
    // ficha que existe mas não é dele nesta campanha dá 400; se o conjunto só não bate (ele criou ou excluiu uma depois
    // da prévia), 409.
    private async Task<Erro?> ErroNasFichasAsync(
        IReadOnlyDictionary<Guid, string> decisoes, IReadOnlyList<Ficha> atuais, CancellationToken cancellationToken)
    {
        var dele = atuais.Select(f => f.Id).ToHashSet();
        var desconhecidas = decisoes.Keys.Where(id => !dele.Contains(id)).ToList();
        if (desconhecidas.Count > 0 && (await fichas.ExistentesAsync(desconhecidas, cancellationToken)).Count > 0)
        {
            return ErrosDeSaida.FichaDeOutro;
        }

        return desconhecidas.Count > 0 || dele.Any(id => !decisoes.ContainsKey(id)) ? ErrosDeSaida.FichasMudaram : null;
    }

    // Só o mestre; ele mesmo não sai (400), e quem não é jogador da campanha dá 404.
    private async Task<Resultado<(CampanhaGuardada Campanha, JogadorGuardado Jogador)>> JogadorParaRemoverAsync(
        Guid userId, Guid campanhaId, Guid jogadorId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (jogadorId == userId)
        {
            return ErrosDeSaida.MestreNaoSai;
        }

        var guardada = await RecarregarAsync(campanhaId, cancellationToken);
        return guardada.Jogadores.SingleOrDefault(j => j.Pessoa.Id == jogadorId) is { } jogador
            ? (guardada, jogador)
            : ErrosDeSaida.JogadorNaoEncontrado;
    }

    // Quem não é da campanha não fica sabendo que ela existe (404); um pedido de outra campanha também "não existe".
    private async Task<Resultado<(Domain.Campanhas.Campanha Campanha, PedidoDeSaida Pedido)>> PedidoDaCampanhaAsync(
        Guid userId, Guid campanhaId, Guid pedidoId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var pedido = await saidas.BuscarAsync(pedidoId, cancellationToken);
        return pedido is not null && pedido.CampaignId == campanhaId ? (acesso.Valor!, pedido) : ErrosDeSaida.PedidoNaoEncontrado;
    }

    // A campanha com as pessoas, logo depois de o acesso confirmar que ela existe.
    private async Task<CampanhaGuardada> RecarregarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken)
            ?? throw new InvalidOperationException($"A campanha {campanhaId} sumiu no meio da requisição.");

    // A remoção já foi confirmada: um arquivo órfão no bucket não justifica falhar a requisição (como no DELETE de ficha).
    private async Task ApagarImagemAsync(string path, CancellationToken cancellationToken)
    {
        try
        {
            await storage.ApagarAsync(path, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao apagar a imagem {Path} do storage", path);
        }
    }

    private PessoaDaCampanhaResponse Pessoa(PessoaGuardada pessoa) => new(pessoa.Id, pessoa.Nome, pessoa.Nick, Url(pessoa.AvatarPath));

    private string? Url(string? path) => path is null ? null : storage.ObterUrlPublica(path);
}

/// <summary>
/// O que a saída gravou e o que falta fazer depois de confirmar a transação.
/// </summary>
/// <param name="Pedido">O pedido pendente que ficou aprovado, se havia.</param>
/// <param name="Excluidas">As fichas excluídas (as outras viraram NPC).</param>
/// <param name="Foto">O path da foto que ele tinha escolhido para a campanha, ou null.</param>
internal sealed record SaidaFeita(
    PedidoDeSaida? Pedido,
    IReadOnlyList<Ficha> Excluidas,
    string DestinoDosDocumentos,
    DocumentosNaSaida Docs,
    Func<CancellationToken, Task> DepoisDasSessoes,
    Func<CancellationToken, Task> DepoisDoPedidoDeTeste,
    string? Foto);

/// <param name="PastaDoMestre">A pasta "Documentos - ex player {nick}", se foi criada.</param>
/// <param name="Afetados">Os documentos do jogador com quem via cada um antes da remoção.</param>
/// <param name="Imagens">As imagens dos documentos excluídos, para apagar depois do commit.</param>
internal sealed record DocumentosNaSaida(Pasta? PastaDoMestre, IReadOnlyList<DocumentoAfetado> Afetados, IReadOnlySet<string> Imagens);

internal sealed record DocumentoAfetado(Guid Id, bool EraPublico, IReadOnlyList<Guid> VisivelPara);
