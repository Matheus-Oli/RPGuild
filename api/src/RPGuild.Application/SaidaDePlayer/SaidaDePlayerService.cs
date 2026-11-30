using Microsoft.Extensions.Logging;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Sessoes;
using RPGuild.Application.Uploads;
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
    SessaoService sessoes,
    ISessoesDaCampanha sessoesDaCampanha,
    ITransacao transacao,
    IStorageService storage,
    INotificador notificador,
    EventosDaSaida eventos,
    EventosDaCampanha eventosDaCampanha,
    EventosDaFicha eventosDaFicha,
    TimeProvider relogio,
    ILogger<SaidaDePlayerService> logger)
{
    /// <summary>
    /// Só jogador (o mestre recebe 403), com um pendente por campanha (409). Depois de gravar, o mestre recebe o aviso
    /// nº 14, e o mestre e o jogador, o LeaveRequestChanged "criado". O request já chega validado.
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
    /// só o LeaveRequestChanged "cancelado".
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
    /// se houver), e os dois, o LeaveRequestChanged "recusado". O request já chega validado.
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
            [.. lista.Select(f => new FichaNaPreviaResponse(f.Id, f.Nome, Url(f.RetratoPath), f.AtualizadoEm))],
            // TODO(documentos): os documentos do jogador na campanha.
            Documentos: 0,
            await sessoes.ContarFuturasDoConvidadoAsync(campanhaId, jogadorId, cancellationToken));
    }

    /// <summary>
    /// Só o mestre, com a decisão de cada ficha atual do jogador. Numa transação só: as fichas viram NPC ou são
    /// excluídas, os layouts dele nas fichas da campanha somem, ele sai dos convites das sessões futuras, da grade e da
    /// campanha, e o pedido pendente (se houver) fica aprovado. Depois de confirmar, os retratos das fichas excluídas
    /// saem do storage, o jogador recebe o aviso nº 15 (aprovada) ou, sem pedido, o nº 16, e saem os eventos.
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
        var campanha = guardada.Campanha;
        var decisoes = request.Fichas!.ToDictionary(f => f.Id, f => f.Acao);
        var presenca = (await sessoesDaCampanha.PresencasAsync(campanhaId, relogio.GetUtcNow(), cancellationToken))
            .GetValueOrDefault(jogadorId) ?? new PresencaResponse(Foi: 0, Total: 0);

        Erro? erro = null;
        PedidoDeSaida? pedido = null;
        List<Ficha> excluidas = [];
        Func<CancellationToken, Task> depoisDasSessoes = _ => Task.CompletedTask;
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

                var agora = relogio.GetUtcNow();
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

                // TODO(documentos): request.Docs (integrar: os documentos dele viram do mestre, privados, na pasta
                // "Documentos - ex player {nick}"; excluir: são apagados). Por enquanto é só validado.
                await layouts.RemoverDoUsuarioNaCampanhaAsync(jogadorId, campanhaId, cancellationToken);
                depoisDasSessoes = await sessoes.TirarDasFuturasAsync(campanhaId, jogadorId, cancellationToken);
                await saidas.TirarJogadorAsync(campanhaId, jogadorId, cancellationToken);

                pedido = await saidas.PendenteAsync(campanhaId, jogadorId, cancellationToken);
                pedido?.Aprovar(agora);
                await saidas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        foreach (var retrato in excluidas.Select(f => f.RetratoPath).OfType<string>())
        {
            await ApagarRetratoAsync(retrato, cancellationToken);
        }

        Aviso aviso = pedido is null
            ? new RemovidoDaCampanha(campanha.Id, campanha.Nome, guardada.Mestre.Nome)
            : new SaidaRespondida(pedido.Id, campanha.Id, campanha.Nome, ResultadosDoPedido.Aprovada, Motivo: null);
        await notificador.NotificarAsync(jogadorId, aviso, cancellationToken);

        // O MemberChanged sai antes de tirar as conexões dele dos grupos: ele também recebe e fecha a campanha.
        await eventosDaCampanha.JogadorSaiuAsync(
            campanhaId, MembroDaCampanhaResponse.De(jogador.Pessoa, PapeisNaCampanha.Jogador, jogador.EntrouEm, presenca, Url), cancellationToken);
        if (pedido is not null)
        {
            await eventos.PedidoMudouAsync(pedido, TiposDeMudancaDoPedido.Aprovado, cancellationToken);
        }

        await eventos.TirarDosGruposAsync(campanhaId, jogadorId, cancellationToken);
        await depoisDasSessoes(cancellationToken);
        foreach (var ficha in excluidas)
        {
            await eventosDaFicha.FichaExcluidaNaSaidaAsync(ficha, campanha.OwnerId, cancellationToken);
        }

        return Vazio.Valor;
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
    private async Task ApagarRetratoAsync(string path, CancellationToken cancellationToken)
    {
        try
        {
            await storage.ApagarAsync(path, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao apagar o retrato {Path} do storage", path);
        }
    }

    private PessoaDaCampanhaResponse Pessoa(PessoaGuardada pessoa) => new(pessoa.Id, pessoa.Nome, pessoa.Nick, Url(pessoa.AvatarPath));

    private string? Url(string? path) => path is null ? null : storage.ObterUrlPublica(path);
}
