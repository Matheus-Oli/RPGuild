using System.Text.Json;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.SaidaDePlayer;
using RPGuild.Application.Sessoes;
using RPGuild.Domain.Notificacoes;

namespace RPGuild.Application.Notificacoes;

public interface INotificador
{
    Task NotificarAsync(Guid userId, Aviso aviso, CancellationToken cancellationToken);

    /// <param name="emailDestino">
    /// Para onde vai o e-mail, quando não é o e-mail atual do usuário: o antigo (nº 4) ou o novo (confirmação).
    /// </param>
    Task NotificarAsync(Guid userId, Aviso aviso, string emailDestino, CancellationToken cancellationToken);

    /// <summary>
    /// Para quem não tem mais conta (ex.: depois de excluí-la): só o e-mail, com o nome e o endereço guardados antes.
    /// </summary>
    Task NotificarSemContaAsync(Aviso aviso, string nome, string email, CancellationToken cancellationToken);
}

/// <summary>
/// Serviço central de notificações: decide os canais pela <see cref="MatrizDeNotificacoes"/>, grava o sininho e manda
/// o e-mail (pela fila ou, nos que levam token, direto).
/// </summary>
public sealed class Notificador(
    INotificacaoRepository notificacoes,
    IFilaDeEmail fila,
    EnvioDeEmail envioDireto,
    IIdentityService identity,
    EventosDoSininho eventos,
    FrontOptions front,
    AgendaOptions agenda,
    TimeProvider relogio) : INotificador
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = GlossarioDoContrato.Instancia };

    /// <summary>
    /// Serializa pelo tipo concreto: os dados são as propriedades do aviso, sem o tipo.
    /// </summary>
    public static string Serializar(Aviso aviso) => JsonSerializer.Serialize(aviso, aviso.GetType(), Json);

    public Task NotificarAsync(Guid userId, Aviso aviso, CancellationToken cancellationToken) =>
        ProcessarAsync(userId, aviso, emailDestino: null, cancellationToken);

    public Task NotificarAsync(Guid userId, Aviso aviso, string emailDestino, CancellationToken cancellationToken) =>
        ProcessarAsync(userId, aviso, emailDestino, cancellationToken);

    private async Task ProcessarAsync(Guid userId, Aviso aviso, string? emailDestino, CancellationToken cancellationToken)
    {
        var canais = MatrizDeNotificacoes.CanaisDe(aviso.Tipo);

        if (canais.Sininho)
        {
            var dados = Serializar(aviso);
            var notificacao = Notificacao.Criar(userId, aviso.Tipo, dados, relogio.GetUtcNow());
            await notificacoes.AdicionarAsync(notificacao, cancellationToken);
            await notificacoes.SalvarAlteracoesAsync(cancellationToken);
            await eventos.CriadaAsync(userId, notificacao, cancellationToken);
        }

        if (canais.Email == EnvioPorEmail.Nenhum)
        {
            return;
        }

        var usuario = await identity.BuscarPerfilAsync(userId, cancellationToken);
        if (usuario is null)
        {
            return;
        }

        await EnviarEmailAsync(canais.Email, Email(aviso, usuario.Nome, emailDestino ?? usuario.Email), cancellationToken);
    }

    public async Task NotificarSemContaAsync(Aviso aviso, string nome, string email, CancellationToken cancellationToken)
    {
        // Sem usuário não há sininho: só o e-mail, se a matriz manda.
        var canais = MatrizDeNotificacoes.CanaisDe(aviso.Tipo);
        if (canais.Email != EnvioPorEmail.Nenhum)
        {
            await EnviarEmailAsync(canais.Email, Email(aviso, nome, email), cancellationToken);
        }
    }

    private async Task EnviarEmailAsync(EnvioPorEmail envio, EmailMessage mensagem, CancellationToken cancellationToken)
    {
        if (envio == EnvioPorEmail.Direto)
        {
            await envioDireto.EnviarAsync(mensagem, cancellationToken);
        }
        else
        {
            fila.Enfileirar(mensagem);
        }
    }

    private EmailMessage Email(Aviso aviso, string nome, string para) => aviso switch
    {
        BoasVindas => EmailTemplates.BoasVindas(nome, para),
        RedefinicaoDeSenha redefinicao => EmailTemplates.RedefinicaoDeSenha(nome, para, redefinicao.Link),
        SenhaAlterada => EmailTemplates.SenhaAlterada(nome, para, front.BaseUrl),
        EmailAlterado alterado => EmailTemplates.EmailAlterado(nome, para, alterado.EmailNovo),
        ConfirmacaoDeEmail confirmacao => EmailTemplates.ConfirmacaoDeNovoEmail(nome, para, confirmacao.Link),
        ContaExcluida => EmailTemplates.ContaExcluida(nome, para),
        AmizadeRecebida pedido => EmailTemplates.PedidoDeAmizade(nome, para, pedido.DeNome, pedido.DeNick, Link("taberna")),
        ConviteRecebido convite => EmailTemplates.ConviteDeCampanha(
            nome, para, convite.CampanhaNome, convite.MestreNome, convite.MestreNick, Link($"convites/{convite.ConviteId}")),
        JogadorEntrou entrou => EmailTemplates.JogadorEntrou(
            nome, para, entrou.CampanhaNome, entrou.Nome, entrou.Nick, Link($"campanhas/{entrou.CampanhaId}")),
        CampanhaExcluida excluida => EmailTemplates.CampanhaExcluida(nome, para, excluida.CampanhaNome, excluida.MestreNome),
        SaidaSolicitada pedido => EmailTemplates.SaidaSolicitada(
            nome, para, pedido.CampanhaNome, pedido.Nome, pedido.Nick, pedido.Mensagem, Link($"campanhas/{pedido.CampanhaId}")),
        SaidaRespondida { Resultado: ResultadosDoPedido.Recusada } recusada => EmailTemplates.SaidaRecusada(
            nome, para, recusada.CampanhaNome, recusada.Motivo, Link($"campanhas/{recusada.CampanhaId}")),
        SaidaRespondida aprovada => EmailTemplates.SaidaAprovada(nome, para, aprovada.CampanhaNome),
        RemovidoDaCampanha removido => EmailTemplates.RemovidoDaCampanha(nome, para, removido.CampanhaNome, removido.MestreNome),
        ConvidadoParaSessao convite => EmailTemplates.ConvidadoParaSessao(
            nome,
            para,
            convite.Titulo,
            convite.CampanhaNome,
            convite.MestreNome,
            convite.MestreNick,
            Horario(convite.Inicio, convite.DuracaoMin),
            LinkDaSessao(convite.SessaoId)),
        SessaoAlterada alterada => EmailTemplates.SessaoAlterada(
            nome, para, alterada.Titulo, alterada.CampanhaNome, Horario(alterada.Inicio, alterada.DuracaoMin), LinkDaSessao(alterada.SessaoId)),
        SessaoCancelada cancelada => EmailTemplates.SessaoCancelada(
            nome, para, cancelada.Titulo, cancelada.CampanhaNome, Horario(cancelada.Inicio, cancelada.DuracaoMin), LinkDaSessao(cancelada.SessaoId)),
        RemovidoDaSessao removido => EmailTemplates.RemovidoDaSessao(
            nome, para, removido.Titulo, removido.CampanhaNome, Horario(removido.Inicio, removido.DuracaoMin), LinkDaSessao(removido.SessaoId)),
        RespostaDeSessao resposta => EmailTemplates.RespostaDeSessao(
            nome,
            para,
            resposta.Titulo,
            resposta.CampanhaNome,
            Horario(resposta.Inicio, resposta.DuracaoMin),
            resposta.Nome,
            resposta.Nick,
            resposta.Status,
            resposta.Motivo,
            LinkDaSessao(resposta.SessaoId)),
        LembreteDe24h lembrete => EmailTemplates.LembreteDeSessao(
            nome, para, lembrete.Titulo, lembrete.CampanhaNome, "amanhã", Horario(lembrete.Inicio, lembrete.DuracaoMin), LinkDaSessao(lembrete.SessaoId)),
        LembreteDe1h lembrete => EmailTemplates.LembreteDeSessao(
            nome, para, lembrete.Titulo, lembrete.CampanhaNome, "daqui a 1 hora", Horario(lembrete.Inicio, lembrete.DuracaoMin), LinkDaSessao(lembrete.SessaoId)),
        CriacaoModerada moderada => EmailTemplates.CriacaoModerada(
            nome, para, moderada.Titulo, moderada.Acao, moderada.Motivo, moderada.Comentario, LinkDaDecisao(moderada.DecisaoId)),
        ContestacaoRespondida respondida => EmailTemplates.ContestacaoRespondida(
            nome, para, respondida.Titulo, respondida.Acao, respondida.Aceita, respondida.Comentario, LinkDaDecisao(respondida.DecisaoId)),
        ContaBloqueada bloqueada => EmailTemplates.ContaBloqueada(
            nome, para, bloqueada.Ate is { } ate ? BloqueioNaEntrada.Momento(ate, agenda.Fuso()) : null, bloqueada.Motivo),
        ContaLiberada => EmailTemplates.ContaLiberada(nome, para, front.BaseUrl),
        CampanhaCancelada cancelada => EmailTemplates.CampanhaCancelada(
            nome, para, cancelada.CampanhaNome, cancelada.MestreNome, BloqueioNaEntrada.Dia(cancelada.Prazo, agenda.Fuso()),
            Link($"campanhas/canceladas/{cancelada.CampanhaId}")),
        CampanhaRestaurada restaurada => EmailTemplates.CampanhaRestaurada(
            nome, para, restaurada.CampanhaNome, restaurada.MestreNome, Link($"campanhas/{restaurada.CampanhaId}")),
        _ => throw new InvalidOperationException($"O tipo \"{aviso.Tipo}\" tem e-mail na matriz, mas não tem modelo de e-mail."),
    };

    private string Link(string rota) => $"{front.BaseUrl.TrimEnd('/')}/{rota}";

    private string LinkDaSessao(Guid sessaoId) => Link($"agenda?sessao={sessaoId}");

    private string LinkDaDecisao(Guid decisaoId) => Link($"moderacao/{decisaoId}");

    private string Horario(DateTimeOffset inicio, int duracaoMin) => HorarioDaSessao.Formatar(inicio, duracaoMin, agenda.Fuso());
}
