using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Moderacao;

namespace RPGuild.Application.Moderacao;

/// <summary>
/// A página Administração. Quem chama já conferiu que a conta é de administrador (a política do controller).
/// </summary>
public sealed class AdministracaoService(
    IModeracaoRepository moderacao,
    IIdentityService identity,
    RespostasDaModeracao respostas,
    INotificador notificador,
    TimeProvider relogio)
{
    public async Task<List<CriacaoDenunciadaResponse>> ListarAbertasAsync(CancellationToken cancellationToken) =>
        await respostas.DenunciadasAsync(
            await moderacao.ListarAbertasAsync(RegrasDaModeracao.MaximoDeAbertas, cancellationToken), cancellationToken);

    /// <param name="contestadas">true: as contestações esperando resposta. false: tudo o que já foi resolvido.</param>
    public async Task<PaginaDeDecisoesResponse> ListarDecisoesAsync(bool contestadas, int pagina, CancellationToken cancellationToken)
    {
        // Uma a mais só para saber se há outra página.
        var decisoes = await moderacao.ListarDecisoesAsync(contestadas, Pular(pagina), RegrasDaModeracao.PorPagina + 1, cancellationToken);
        return new PaginaDeDecisoesResponse(
            await respostas.DecisoesAsync([.. decisoes.Take(RegrasDaModeracao.PorPagina)], cancellationToken),
            decisoes.Count > RegrasDaModeracao.PorPagina);
    }

    public async Task<PaginaDoHistoricoResponse> ListarHistoricoAsync(int pagina, CancellationToken cancellationToken)
    {
        var acoes = await moderacao.ListarHistoricoAsync(Pular(pagina), RegrasDaModeracao.PorPagina + 1, cancellationToken);
        return new PaginaDoHistoricoResponse(
            [
                .. acoes.Take(RegrasDaModeracao.PorPagina)
                    .Select(a => new AcaoDoHistoricoResponse(a.Id, a.Tipo, a.Alvo, a.AlvoNick, a.Motivo, a.Comentario, a.CreatedAt)),
            ],
            acoes.Count > RegrasDaModeracao.PorPagina);
    }

    /// <summary>
    /// O e-mail que o autor vai receber com esta decisão, sem mandar nada. Null em ignore: ninguém recebe.
    /// </summary>
    public async Task<Resultado<EmailDaDecisaoResponse?>> VerEmailAsync(
        Guid itemId, DecidirRequest request, CancellationToken cancellationToken)
    {
        if (await moderacao.BuscarDenunciadaAsync(itemId, cancellationToken) is not { } busca)
        {
            return ErrosDaModeracao.SemDenunciasAbertas;
        }

        if (request.Acao == AcoesDaDecisao.Ignorar
            || await identity.BuscarPerfilAsync(busca.Item.UserId, cancellationToken) is not { } autor)
        {
            return (EmailDaDecisaoResponse?)null;
        }

        var email = EmailTemplates.CriacaoModerada(
            autor.Nome, autor.Email, busca.Item.Nome, request.Acao!, request.Motivo!, request.Comentario!.Trim(), "(o link para contestar entra aqui)");
        return new EmailDaDecisaoResponse(email.Assunto, email.Texto);
    }

    /// <summary>
    /// Resolve todas as denúncias abertas da criação de uma vez.
    /// </summary>
    public async Task<Resultado<Vazio>> DecidirAsync(
        Guid adminId, Guid itemId, DecidirRequest request, CancellationToken cancellationToken)
    {
        if (await moderacao.BuscarDenunciadaAsync(itemId, cancellationToken) is not { } busca)
        {
            return ErrosDaModeracao.SemDenunciasAbertas;
        }

        var (item, denuncias) = busca;
        var ignorar = request.Acao == AcoesDaDecisao.Ignorar;
        var decisao = DecisaoDaModeracao.Criar(
            item, request.Acao!, ignorar ? null : request.Motivo, ignorar ? null : request.Comentario!.Trim(), relogio.GetUtcNow());
        moderacao.Adicionar(decisao);
        foreach (var denuncia in denuncias)
        {
            denuncia.Resolver(decisao.Id);
        }

        if (request.Acao == AcoesDaDecisao.TirarDoAr)
        {
            item.TirarDoAr(decisao.Id);
        }

        await RegistrarAsync(
            adminId,
            request.Acao switch
            {
                AcoesDaDecisao.Ignorar => TiposDeAcaoDoAdministrador.DenunciaIgnorada,
                AcoesDaDecisao.Advertir => TiposDeAcaoDoAdministrador.AutorAdvertido,
                _ => TiposDeAcaoDoAdministrador.CriacaoForaDoAr,
            },
            decisao,
            decisao.Comentario,
            cancellationToken);
        await moderacao.SalvarAlteracoesAsync(cancellationToken);

        if (!ignorar)
        {
            await notificador.NotificarAsync(
                item.UserId, new CriacaoModerada(decisao.Id, item.Nome, decisao.Acao, decisao.Motivo!, decisao.Comentario!), cancellationToken);
        }

        return Vazio.Valor;
    }

    /// <summary>
    /// Aceitar põe no ar de novo a criação que esta decisão tirou.
    /// </summary>
    public async Task<Resultado<Vazio>> ResponderContestacaoAsync(
        Guid adminId, Guid decisaoId, ResponderContestacaoRequest request, CancellationToken cancellationToken)
    {
        if (await moderacao.BuscarDecisaoAsync(decisaoId, cancellationToken) is not { } decisao)
        {
            return ErrosDaModeracao.DecisaoNaoEncontrada;
        }

        if (decisao.Contestacao is null || decisao.ContestacaoAceita is not null)
        {
            return ErrosDaModeracao.SemContestacaoAberta;
        }

        var aceita = request.Aceita!.Value;
        var comentario = string.IsNullOrWhiteSpace(request.Comentario) ? null : request.Comentario.Trim();
        decisao.ResponderContestacao(aceita, comentario, relogio.GetUtcNow());

        if (aceita
            && decisao.ItemId is { } itemId
            && await moderacao.BuscarItemAsync(itemId, cancellationToken) is { } item
            && item.RemocaoId == decisao.Id)
        {
            item.VoltarAoAr();
        }

        await RegistrarAsync(
            adminId,
            aceita ? TiposDeAcaoDoAdministrador.ContestacaoAceita : TiposDeAcaoDoAdministrador.ContestacaoRecusada,
            decisao,
            comentario,
            cancellationToken);
        await moderacao.SalvarAlteracoesAsync(cancellationToken);

        if (decisao.AutorId is { } autorId)
        {
            await notificador.NotificarAsync(
                autorId, new ContestacaoRespondida(decisao.Id, decisao.Nome, decisao.Acao, aceita, comentario), cancellationToken);
        }

        return Vazio.Valor;
    }

    private async Task RegistrarAsync(
        Guid adminId, string tipo, DecisaoDaModeracao decisao, string? comentario, CancellationToken cancellationToken)
    {
        var autor = decisao.AutorId is { } id ? await identity.BuscarPerfilAsync(id, cancellationToken) : null;
        moderacao.Adicionar(AcaoDoAdministrador.Criar(
            adminId, tipo, decisao.Nome, autor?.Nick, decisao.Motivo, comentario, relogio.GetUtcNow()));
    }

    private static int Pular(int pagina) => (Math.Clamp(pagina, 1, RegrasDaModeracao.MaximoDePaginas) - 1) * RegrasDaModeracao.PorPagina;
}
