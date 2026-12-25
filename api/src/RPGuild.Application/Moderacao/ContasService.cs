using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Moderacao;

namespace RPGuild.Application.Moderacao;

/// <summary>
/// A aba Contas da Administração: achar, suspender (com prazo), banir (sem prazo) e desfazer.
/// </summary>
public sealed class ContasService(
    IContasRepository contas,
    IModeracaoRepository moderacao,
    IIdentityService identity,
    IAssinaturaDePushRepository assinaturasDePush,
    CampanhasCanceladas campanhas,
    ContasBloqueadas bloqueadas,
    BloqueioNaEntrada naEntrada,
    IContaTempoReal tempoReal,
    INotificador notificador,
    IStorageService storage,
    ITransacao transacao,
    TimeProvider relogio)
{
    public async Task<PaginaDeContasResponse> ListarAsync(
        string? busca, bool soBloqueadas, int pagina, CancellationToken cancellationToken)
    {
        var texto = busca?.Trim().TrimStart('@') ?? string.Empty;
        var pular = (Math.Clamp(pagina, 1, RegrasDaModeracao.MaximoDePaginas) - 1) * RegrasDaModeracao.PorPagina;
        var lista = await contas.ListarAsync(
            texto.Length == 0 ? null : texto[..Math.Min(texto.Length, RegrasDasContas.BuscaTamanhoMaximo)],
            soBloqueadas,
            relogio.GetUtcNow(),
            pular,
            RegrasDaModeracao.PorPagina + 1,
            cancellationToken);
        return new PaginaDeContasResponse(
            [.. lista.Take(RegrasDaModeracao.PorPagina).Select(Resposta)], lista.Count > RegrasDaModeracao.PorPagina);
    }

    /// <summary>
    /// A pessoa sai do site na hora e recebe o motivo por e-mail. Os jogadores das campanhas dela ficam sabendo, sem o
    /// motivo; no banimento, as campanhas são canceladas. Uma suspensão pode ser trocada por outra ou por banimento.
    /// </summary>
    public async Task<Resultado<Vazio>> BloquearAsync(
        Guid adminId, Guid userId, BloquearContaRequest request, CancellationToken cancellationToken)
    {
        if (await identity.BuscarPerfilAsync(userId, cancellationToken) is not { } perfil)
        {
            return ErrosDasContas.NaoEncontrada;
        }

        if (perfil.EhAdministrador)
        {
            return ErrosDasContas.EhAdministrador;
        }

        if (perfil.Bloqueio is { Ate: null })
        {
            return ErrosDasContas.JaBanida;
        }

        var agora = relogio.GetUtcNow();
        var bloqueio = new BloqueioDaConta(agora, request.Dias is { } dias ? agora.AddDays(dias) : null, request.Motivo!.Trim());
        Func<CancellationToken, Task> avisarOsJogadores = _ => Task.CompletedTask;
        await transacao.ExecutarAsync(
            async () =>
            {
                await contas.GravarBloqueioAsync(userId, bloqueio, cancellationToken);
                await assinaturasDePush.ApagarTodasDoUsuarioAsync(userId, cancellationToken);
                avisarOsJogadores = bloqueio.Ate is { } ate
                    ? await campanhas.PrepararAvisoDeSuspensaoAsync(userId, ate, cancellationToken)
                    : await campanhas.CancelarDoMestreAsync(userId, cancellationToken);
                moderacao.Adicionar(AcaoDoAdministrador.Criar(
                    adminId,
                    bloqueio.Ate is null ? TiposDeAcaoDoAdministrador.ContaBanida : TiposDeAcaoDoAdministrador.ContaSuspensa,
                    perfil.Nome,
                    perfil.Nick,
                    request.Dias is null ? null : $"{request.Dias}d",
                    bloqueio.Motivo,
                    agora));
                await moderacao.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        // Daqui em diante o access token dela já não vale.
        bloqueadas.Bloquear(userId, bloqueio.Ate);
        await tempoReal.DerrubarAsync(userId, new ContaBloqueadaEvento(naEntrada.Mensagem(bloqueio)), cancellationToken);
        await notificador.NotificarAsync(userId, new ContaBloqueada(bloqueio.Ate, bloqueio.Motivo), cancellationToken);
        await avisarOsJogadores(cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// A pessoa volta a entrar. Num banimento, as campanhas que ainda não foram apagadas voltam como estavam.
    /// </summary>
    public async Task<Resultado<Vazio>> DesfazerAsync(Guid adminId, Guid userId, CancellationToken cancellationToken)
    {
        if (await identity.BuscarPerfilAsync(userId, cancellationToken) is not { } perfil)
        {
            return ErrosDasContas.NaoEncontrada;
        }

        var agora = relogio.GetUtcNow();
        if (perfil.Bloqueio is not { } bloqueio || !bloqueio.Vale(agora))
        {
            return ErrosDasContas.SemBloqueio;
        }

        Func<CancellationToken, Task> avisarOsJogadores = _ => Task.CompletedTask;
        await transacao.ExecutarAsync(
            async () =>
            {
                await contas.GravarBloqueioAsync(userId, null, cancellationToken);
                if (bloqueio.Ate is null)
                {
                    avisarOsJogadores = await campanhas.RestaurarDoMestreAsync(userId, cancellationToken);
                }

                moderacao.Adicionar(AcaoDoAdministrador.Criar(
                    adminId, TiposDeAcaoDoAdministrador.BloqueioDesfeito, perfil.Nome, perfil.Nick, null, null, agora));
                await moderacao.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        bloqueadas.Liberar(userId);
        await notificador.NotificarAsync(userId, new ContaLiberada(), cancellationToken);
        await avisarOsJogadores(cancellationToken);
        return Vazio.Valor;
    }

    private ContaResponse Resposta(ContaGuardada c) => new(
        c.Id,
        c.Nome,
        c.Nick,
        c.Email,
        c.AvatarPath is null ? null : storage.ObterUrlPublica(c.AvatarPath),
        c.CriadaEm,
        c.VistaEm,
        c.EhAdministrador,
        c.ComoMestre,
        c.Jogadores,
        c.Bloqueio is null ? null : new BloqueioResponse(c.Bloqueio.Desde, c.Bloqueio.Ate, c.Bloqueio.Motivo));
}
