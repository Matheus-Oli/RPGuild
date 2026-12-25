using Microsoft.Extensions.Logging;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Conversas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.SaidaDePlayer;
using RPGuild.Application.Sessoes;
using RPGuild.Application.Uploads;

namespace RPGuild.Application.Contas;

/// <summary>
/// Exclusão da própria conta (<c>DELETE /api/me</c>). Bloqueada para quem é mestre de alguma campanha: ela precisa ser
/// excluída antes. Apaga tudo da pessoa; as atividades das campanhas ficam, com o nome gravado no snapshot.
/// </summary>
public sealed class ExclusaoDeContaService(
    IIdentityService identity,
    ICampanhaRepository campanhas,
    ICampanhasCanceladasRepository canceladas,
    SaidaDePlayerService saidas,
    ISessaoRepository sessoes,
    ConversaService conversas,
    ITransacao transacao,
    IStorageService storage,
    INotificador notificador,
    IValidadorDoGoogle google,
    TimeProvider relogio,
    ILogger<ExclusaoDeContaService> logger)
{
    /// <summary>
    /// Confere a senha atual (com o bloqueio do login: errada conta no contador, e a conta bloqueada dá 423) ou, na conta
    /// sem senha, a confirmação pelo Google (<see cref="ConfirmacaoDoGoogle"/>). Numa
    /// transação só: a pessoa sai de cada campanha em que joga como numa remoção com fichas e documentos excluídos, os
    /// convites de sessão dela somem (todos, também os das campanhas de que já saiu) e o usuário é apagado; o resto
    /// (amizades e pedidos, notificações, tours, rolagens, refresh tokens, convites de campanha recebidos, pedidos de
    /// saída) vai junto pelo cascade do banco. Depois de confirmar: o avatar sai do storage, saem os eventos de cada
    /// campanha e o e-mail "conta excluída" vai para o endereço que a conta tinha.
    /// </summary>
    public async Task<Resultado<Vazio>> ExcluirAsync(Guid userId, ExcluirContaRequest request, CancellationToken cancellationToken)
    {
        var confirmacao = await ConfirmarAsync(userId, request, cancellationToken);
        if (!confirmacao.Sucesso)
        {
            return confirmacao.Erro!;
        }

        var perfil = confirmacao.Valor!;
        Erro? erro = null;
        List<Func<CancellationToken, Task>> depois = [];
        await transacao.ExecutarAsync(
            async () =>
            {
                // Antes de mexer em qualquer coisa: com o erro, a transação confirma sem nada gravado.
                var dela = await campanhas.ListarDoUsuarioAsync(userId, cancellationToken);
                var comoMestre = dela.Where(c => c.Campanha.OwnerId == userId).ToList();
                if (comoMestre.Count > 0)
                {
                    erro = ErrosDeConta.MestreDeCampanhas([.. comoMestre.Select(c => new CampanhaDoMestreResponse(c.Campanha.Id, c.Campanha.Nome))]);
                    return;
                }

                // As canceladas também: as fichas e os documentos dela ainda estão lá até o fim do prazo.
                foreach (var campanha in dela.Concat(await canceladas.CanceladasDoJogadorAsync(userId, cancellationToken)))
                {
                    depois.Add(await saidas.TirarNaExclusaoDaContaAsync(campanha, userId, cancellationToken));
                }

                // Os convites de sessão são restrict: os das sessões passadas (e os das campanhas de que ela já tinha
                // saído) ficariam presos ao usuário.
                await sessoes.RemoverTodosOsConvitesAsync(userId, cancellationToken);
                // As conversas de dois somem para os dois lados, e os grupos dela passam adiante.
                depois.Add(await conversas.TirarNaExclusaoDaContaAsync(userId, cancellationToken));
                await identity.ExcluirAsync(userId, cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        if (perfil.AvatarPath is not null)
        {
            await ApagarAvatarAsync(perfil.AvatarPath, cancellationToken);
        }

        foreach (var acao in depois)
        {
            await acao(cancellationToken);
        }

        await notificador.NotificarSemContaAsync(new ContaExcluida(), perfil.Nome, perfil.Email, cancellationToken);
        return Vazio.Valor;
    }

    private async Task<Resultado<DadosDoPerfil>> ConfirmarAsync(
        Guid userId, ExcluirContaRequest request, CancellationToken cancellationToken)
    {
        var perfil = await identity.BuscarPerfilAsync(userId, cancellationToken);
        if (perfil is null)
        {
            return ErrosDeConta.SessaoInvalida;
        }

        if (perfil.TemSenha)
        {
            return string.IsNullOrEmpty(request.Senha)
                ? ErrosDeConta.SenhaIncorreta
                : await identity.ConferirSenhaAsync(userId, request.Senha, cancellationToken);
        }

        if (!google.Habilitado)
        {
            return ErrosDeConta.GoogleIndisponivel;
        }

        var identidade = string.IsNullOrEmpty(request.IdToken)
            ? null
            : await google.ValidarAsync(request.IdToken, cancellationToken);
        return ConfirmacaoDoGoogle.Conferir(identidade, perfil, relogio.GetUtcNow()) is { } erro ? erro : perfil;
    }

    // A conta já foi excluída: um arquivo órfão no bucket não justifica falhar a requisição.
    private async Task ApagarAvatarAsync(string path, CancellationToken cancellationToken)
    {
        try
        {
            await storage.ApagarAsync(path, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao apagar o avatar {Path} do storage na exclusão da conta", path);
        }
    }
}
