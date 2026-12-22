using System.Text.Json;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Pedido de teste do mestre ("O mestre pediu: Percepção"). Só um aberto por campanha; os chamados respondem pelo
/// POST /rolls com o pedidoId. A CD e o sucesso de cada um só aparecem para o mestre.
/// </summary>
public sealed class PedidoDeTesteService(
    IRolagemRepository rolagens,
    ICampanhaRepository campanhas,
    AcessoACampanha acessos,
    RespostasDasRolagens respostas,
    EventosDaBandeja eventos,
    ITransacao transacao,
    TimeProvider relogio)
{
    public const string MotivoNaoEJogador = "not_player";

    /// <summary>
    /// Só o mestre, chamando só jogadores da campanha (400 com os recusados). Com outro pedido aberto, 409. O request já
    /// chega validado.
    /// </summary>
    public async Task<Resultado<PedidoDeTesteResponse>> CriarAsync(
        Guid userId, Guid campanhaId, CriarPedidoDeTesteRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var chamados = request.UserIds.Distinct().ToList();
        List<ChamadoRecusado> recusados = [];
        foreach (var chamado in chamados)
        {
            if (!await campanhas.EhJogadorAsync(campanhaId, chamado, cancellationToken))
            {
                recusados.Add(new ChamadoRecusado(chamado, MotivoNaoEJogador));
            }
        }

        // No teste oposto, o outro lado pode ser o próprio mestre (rolando com uma ficha de NPC).
        if (request.Teste.Oposto is { } oposto)
        {
            if (oposto.UserId != userId && !await campanhas.EhJogadorAsync(campanhaId, oposto.UserId, cancellationToken))
            {
                recusados.Add(new ChamadoRecusado(oposto.UserId, MotivoNaoEJogador));
            }
            else
            {
                chamados.Add(oposto.UserId);
            }
        }

        if (recusados.Count > 0)
        {
            return ErrosDaBandeja.ChamadosInvalidos(recusados);
        }

        if (await rolagens.PedidoAbertoAsync(campanhaId, travar: false, cancellationToken) is not null)
        {
            return ErrosDaBandeja.PedidoJaAberto;
        }

        var t = request.Teste;
        var teste = new TesteDoPedidoResponse(
            t.Tipo,
            t.Tipo == RegrasDaBandeja.TipoLivre ? RegrasDaBandeja.FormulaLivre(t.Chave)! : t.Chave.Trim(),
            t.Rotulo.Trim(),
            t.Dificuldade,
            t.Segundo is { } segundo ? new TesteSimplesDoPedido(segundo.Tipo, segundo.Chave.Trim(), segundo.Rotulo.Trim()) : null,
            t.Oposto is { } lado ? new LadoOpostoDoPedido(lado.UserId, lado.Tipo, lado.Chave.Trim(), lado.Rotulo.Trim()) : null,
            PerdaDeSanidade.Normalizar(t.PerdaDeSanidade),
            t.Combate,
            t.DificuldadeNumerica,
            t.Grupo,
            t.Iniciativa is true ? true : null,
            t.DlEscondida is true ? true : null);
        var pedido = PedidoDeTeste.Criar(
            campanhaId, userId, JsonSerializer.Serialize(teste, RegrasDeRolagem.Json), request.Cd, chamados, relogio.GetUtcNow(), request.Cego ?? false);
        await rolagens.AdicionarAsync(pedido, cancellationToken);
        try
        {
            await rolagens.SalvarAlteracoesAsync(cancellationToken);
        }
        catch (PedidoAbertoJaExisteException)
        {
            // Outro pedido abriu ao mesmo tempo.
            return ErrosDaBandeja.PedidoJaAberto;
        }

        var guardado = await rolagens.GuardadoAsync(pedido, cancellationToken);
        await eventos.PedidoMudouAsync(campanhaId, userId, guardado, cancellationToken);
        return respostas.Pedido(guardado, completo: true);
    }

    /// <summary>
    /// Só o mestre. Pedido de outra campanha, 404; já encerrado, 409.
    /// </summary>
    public async Task<Resultado<Vazio>> EncerrarAsync(Guid userId, Guid campanhaId, Guid pedidoId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        Erro? erro = null;
        PedidoDeTeste? pedido = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                pedido = await rolagens.PedidoParaAlterarAsync(pedidoId, cancellationToken);
                if (pedido is null || pedido.CampaignId != campanhaId)
                {
                    erro = ErrosDaBandeja.PedidoNaoEncontrado;
                    return;
                }

                if (!pedido.Encerrar(relogio.GetUtcNow()))
                {
                    erro = ErrosDaBandeja.PedidoEncerrado;
                    return;
                }

                await rolagens.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.PedidoMudouAsync(campanhaId, userId, await rolagens.GuardadoAsync(pedido!, cancellationToken), cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// O pedido aberto, para qualquer membro (a CD só para o mestre); ou null.
    /// </summary>
    public async Task<Resultado<PedidoDeTesteResponse?>> AtualAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return await AbertoAsync(campanhaId, completo: acesso.Valor!.OwnerId == userId, cancellationToken);
    }

    public async Task<PedidoDeTesteResponse?> AbertoAsync(Guid campanhaId, bool completo, CancellationToken cancellationToken)
    {
        var pedido = await rolagens.PedidoAbertoAsync(campanhaId, travar: false, cancellationToken);
        return pedido is null ? null : respostas.Pedido(await rolagens.GuardadoAsync(pedido, cancellationToken), completo);
    }

    /// <summary>
    /// Na remoção do jogador, dentro da transação dela: ele sai dos chamados do pedido aberto, que encerra se não sobrar
    /// ninguém ou se todos os que sobraram já rolaram. Devolve o que fazer depois do commit (o RollRequestChanged).
    /// </summary>
    public async Task<Func<CancellationToken, Task>> TirarJogadorAsync(
        Guid campanhaId, Guid mestreId, Guid jogadorId, CancellationToken cancellationToken)
    {
        var pedido = await rolagens.PedidoAbertoAsync(campanhaId, travar: true, cancellationToken);
        if (pedido is null || !pedido.TirarChamado(jogadorId, relogio.GetUtcNow()))
        {
            return _ => Task.CompletedTask;
        }

        await rolagens.SalvarAlteracoesAsync(cancellationToken);
        return async ct => await eventos.PedidoMudouAsync(campanhaId, mestreId, await rolagens.GuardadoAsync(pedido, ct), ct);
    }
}
