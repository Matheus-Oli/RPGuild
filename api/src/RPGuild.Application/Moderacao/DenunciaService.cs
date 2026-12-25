using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Oficina;
using RPGuild.Application.Taberna;
using RPGuild.Domain.Moderacao;

namespace RPGuild.Application.Moderacao;

/// <summary>
/// O lado de quem usa o site: denunciar uma criação da oficina, ver a decisão sobre a própria criação e contestar.
/// </summary>
public sealed class DenunciaService(
    IModeracaoRepository moderacao,
    IOficinaRepository oficina,
    IIdentityService identity,
    RespostasDaModeracao respostas,
    INotificador notificador,
    TimeProvider relogio)
{
    /// <summary>
    /// Os administradores são avisados na primeira denúncia aberta da criação; as seguintes só somam na lista.
    /// </summary>
    public async Task<Resultado<Vazio>> DenunciarAsync(
        Guid userId, string codigo, DenunciarRequest request, CancellationToken cancellationToken)
    {
        if (await oficina.VerPorCodigoAsync(codigo, userId, cancellationToken) is not { } guardado)
        {
            return ErrosDaOficina.NaoEncontrado;
        }

        if (guardado.Item.UserId == userId)
        {
            return ErrosDaModeracao.DenunciaDaPropria;
        }

        var texto = string.IsNullOrWhiteSpace(request.Texto) ? null : request.Texto.Trim();
        var denuncia = Denuncia.Criar(guardado.Item.Id, userId, request.Motivo!, texto, relogio.GetUtcNow());
        if (!await moderacao.DenunciarAsync(denuncia, cancellationToken))
        {
            return ErrosDaModeracao.JaDenunciada;
        }

        if (await moderacao.ContarAbertasAsync(guardado.Item.Id, cancellationToken) == 1)
        {
            await AvisarAdministradoresAsync(new CriacaoDenunciadaAviso(guardado.Item.Nome), cancellationToken);
        }

        return Vazio.Valor;
    }

    /// <summary>
    /// Só o autor da criação, e só se ele foi avisado (a denúncia ignorada não aparece para ele).
    /// </summary>
    public async Task<Resultado<DecisaoResponse>> VerDecisaoAsync(Guid userId, Guid id, CancellationToken cancellationToken) =>
        await BuscarDoAutorAsync(userId, id, cancellationToken) is { } decisao
            ? await RespostaAsync(userId, decisao, cancellationToken)
            : ErrosDaModeracao.DecisaoNaoEncontrada;

    public async Task<Resultado<DecisaoResponse>> ContestarAsync(
        Guid userId, Guid id, ContestarRequest request, CancellationToken cancellationToken)
    {
        if (await BuscarDoAutorAsync(userId, id, cancellationToken) is not { } decisao)
        {
            return ErrosDaModeracao.DecisaoNaoEncontrada;
        }

        if (decisao.Contestacao is not null)
        {
            return ErrosDaModeracao.JaContestada;
        }

        decisao.Contestar(request.Texto!.Trim(), relogio.GetUtcNow());
        await moderacao.SalvarAlteracoesAsync(cancellationToken);
        await AvisarAdministradoresAsync(new ContestacaoRecebida(decisao.Nome), cancellationToken);
        return await RespostaAsync(userId, decisao, cancellationToken);
    }

    private async Task<DecisaoDaModeracao?> BuscarDoAutorAsync(Guid userId, Guid id, CancellationToken cancellationToken) =>
        await moderacao.BuscarDecisaoAsync(id, cancellationToken) is { } decisao
        && decisao.AutorId == userId
        && decisao.Acao != AcoesDaDecisao.Ignorar
            ? decisao
            : null;

    private async Task<DecisaoResponse> RespostaAsync(Guid userId, DecisaoDaModeracao decisao, CancellationToken cancellationToken)
    {
        var autor = (await identity.BuscarPerfilAsync(userId, cancellationToken))!;
        var pessoa = new PessoaDaLista(autor.Id, autor.Nome, autor.Nick, autor.AvatarPath);
        return (await respostas.DecisoesAsync([new DecisaoGuardada(decisao, pessoa)], cancellationToken))[0];
    }

    private async Task AvisarAdministradoresAsync(Aviso aviso, CancellationToken cancellationToken)
    {
        foreach (var admin in await moderacao.ListarAdministradoresAsync(cancellationToken))
        {
            await notificador.NotificarAsync(admin, aviso, cancellationToken);
        }
    }
}
