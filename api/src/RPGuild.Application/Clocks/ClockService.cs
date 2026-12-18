using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Clocks;

namespace RPGuild.Application.Clocks;

/// <summary>
/// Os Clocks compartilhados do Fabula Ultima (livro básico, p. 52–55). Todos da campanha leem (o jogador, só os
/// visíveis); só o mestre cria, edita, avança, volta, reordena e apaga. Cada mudança empurra o ClockChanged. Os
/// requests já chegam validados.
/// </summary>
public sealed class ClockService(
    IClockRepository clocks,
    AcessoACampanha acessos,
    EventosDosClocks eventos,
    ITransacao transacao,
    TimeProvider relogio)
{
    public async Task<Resultado<List<ClockResponse>>> ListarAsync(
        Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var lista = await clocks.DaCampanhaAsync(campanhaId, soVisiveis: acesso.Valor!.OwnerId != userId, cancellationToken);
        return lista.Select(Resposta).ToList();
    }

    public async Task<Resultado<ClockResponse>> CriarAsync(
        Guid userId, Guid campanhaId, SalvarClockRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var agora = relogio.GetUtcNow();
        var ordem = await clocks.ProximaOrdemAsync(campanhaId, cancellationToken);
        var clock = ClockDaCampanha.Criar(
            campanhaId, request.Nome!.Trim(), request.Tipo!, request.Secoes!.Value, request.VisivelParaJogadores!.Value, ordem, agora);
        await clocks.AdicionarAsync(clock, cancellationToken);
        await clocks.SalvarAlteracoesAsync(cancellationToken);

        await eventos.MudouAsync(campanhaId, clock.Id, AcoesNoClock.Criado, clock.VisivelParaJogadores, cancellationToken);
        return Resposta(clock);
    }

    public async Task<Resultado<ClockResponse>> EditarAsync(
        Guid userId, Guid campanhaId, Guid clockId, SalvarClockRequest request, CancellationToken cancellationToken)
    {
        var visivelAntes = false;
        var resultado = await AlterarAsync(
            userId,
            campanhaId,
            clockId,
            clock =>
            {
                visivelAntes = clock.VisivelParaJogadores;
                clock.Editar(
                    request.Nome!.Trim(), request.Tipo!, request.Secoes!.Value, request.VisivelParaJogadores!.Value, relogio.GetUtcNow());
            },
            cancellationToken);
        if (resultado.Sucesso)
        {
            await eventos.MudouAsync(
                campanhaId, clockId, AcoesNoClock.Alterado, visivelAntes || resultado.Valor!.VisivelParaJogadores, cancellationToken);
        }

        return resultado;
    }

    /// <summary>
    /// Preenche ou apaga seções (o delta), parando em 0 e no total.
    /// </summary>
    public async Task<Resultado<ClockResponse>> AvancarAsync(
        Guid userId, Guid campanhaId, Guid clockId, AvancarClockRequest request, CancellationToken cancellationToken)
    {
        var resultado = await AlterarAsync(
            userId, campanhaId, clockId, clock => clock.Avancar(request.Delta!.Value, relogio.GetUtcNow()), cancellationToken);
        if (resultado.Sucesso)
        {
            await eventos.MudouAsync(
                campanhaId, clockId, AcoesNoClock.Avancado, resultado.Valor!.VisivelParaJogadores, cancellationToken);
        }

        return resultado;
    }

    public async Task<Resultado<List<ClockResponse>>> OrdenarAsync(
        Guid userId, Guid campanhaId, OrdenarClocksRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var ids = request.ClockIds!;
        Erro? erro = null;
        IReadOnlyList<ClockDaCampanha> todos = [];
        await transacao.ExecutarAsync(
            async () =>
            {
                todos = await clocks.TodosParaAlterarAsync(campanhaId, cancellationToken);
                if (ids.Count != todos.Count || ids.Distinct().Count() != ids.Count || !todos.All(c => ids.Contains(c.Id)))
                {
                    erro = ErrosDosClocks.OrdemInvalida;
                    return;
                }

                var agora = relogio.GetUtcNow();
                foreach (var clock in todos)
                {
                    clock.MudarOrdem(ids.ToList().IndexOf(clock.Id), agora);
                }

                await clocks.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.MudouAsync(campanhaId, null, AcoesNoClock.Reordenado, visivel: true, cancellationToken);
        return todos.OrderBy(c => c.Ordem).Select(Resposta).ToList();
    }

    public async Task<Resultado<Vazio>> ApagarAsync(Guid userId, Guid campanhaId, Guid clockId, CancellationToken cancellationToken)
    {
        var visivel = false;
        var resultado = await AlterarAsync(
            userId,
            campanhaId,
            clockId,
            clock =>
            {
                visivel = clock.VisivelParaJogadores;
                clocks.Remover(clock);
            },
            cancellationToken);
        if (!resultado.Sucesso)
        {
            return resultado.Erro!;
        }

        await eventos.MudouAsync(campanhaId, clockId, AcoesNoClock.Excluido, visivel, cancellationToken);
        return Vazio.Valor;
    }

    // Só o mestre, numa campanha de Fabula Ultima; o Clock travado durante a mudança.
    private async Task<Resultado<ClockResponse>> AlterarAsync(
        Guid userId, Guid campanhaId, Guid clockId, Action<ClockDaCampanha> mudar, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        ClockDaCampanha? clock = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                clock = await clocks.BuscarParaAlterarAsync(campanhaId, clockId, cancellationToken);
                if (clock is null)
                {
                    return;
                }

                mudar(clock);
                await clocks.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        return clock is null ? ErrosDosClocks.ClockNaoEncontrado : Resposta(clock);
    }

    private static Resultado<Campanha> Conferir(Resultado<Campanha> acesso) =>
        acesso.Sucesso && acesso.Valor!.SystemId != RegrasDosClocks.SistemaFabulaUltima ? ErrosDosClocks.SoNoFabulaUltima : acesso;

    private static ClockResponse Resposta(ClockDaCampanha c) =>
        new(c.Id, c.Nome, c.Tipo, c.Secoes, c.Preenchidas, c.VisivelParaJogadores, c.Ordem);
}
