namespace RPGuild.Application.Notificacoes;

/// <summary>
/// Os tipos como ficam gravados em notifications.tipo. O front monta o texto a partir do tipo e dos dados.
/// </summary>
public static class TiposDeNotificacao
{
    public const string BoasVindas = "welcome";
    public const string RedefinicaoDeSenha = "password_reset";
    public const string SenhaAlterada = "password_changed";
    public const string EmailAlterado = "email_changed";
    public const string ConfirmacaoDeEmail = "email_confirmation";
    public const string ContaExcluida = "account_deleted";
    public const string AmizadeRecebida = "friend_request_received";
    public const string AmizadeAceita = "friend_request_accepted";
    public const string AmizadeRecusada = "friend_request_declined";
    public const string CampanhaEditada = "campaign_updated";
    public const string CampanhaExcluida = "campaign_deleted";
    public const string ConviteRecebido = "invite_received";
    public const string ConviteAceito = "invite_accepted";
    public const string ConviteRecusado = "invite_declined";
    public const string ConviteCancelado = "invite_canceled";
    public const string JogadorEntrou = "player_joined";
    public const string SaidaSolicitada = "leave_requested";
    public const string SaidaRespondida = "leave_request_answered";
    public const string RemovidoDaCampanha = "removed_from_campaign";
    public const string ConvidadoParaSessao = "session_invite";
    public const string SessaoAlterada = "session_updated";
    public const string SessaoCancelada = "session_canceled";
    public const string RemovidoDaSessao = "session_uninvited";
    public const string RespostaDeSessao = "session_response";
    public const string ConflitoDeHorario = "session_conflict";
    public const string LembreteDe24h = "session_reminder_24h";
    public const string LembreteDe1h = "session_reminder_1h";
    public const string DocumentoPublicado = "document_published";
    public const string DocumentoEditado = "document_updated";
    public const string DocumentoCompartilhado = "document_shared";
    public const string MensagemRecebida = "conversation_message";
    public const string MencaoNaConversa = "conversation_mention";
    public const string ChamadaAberta = "call_started";
    public const string ItemDaOficinaMudou = "workshop_item_updated";
    public const string CriacaoDenunciada = "workshop_item_reported";
    public const string CriacaoModerada = "workshop_item_moderated";
    public const string ContestacaoRecebida = "moderation_appeal_received";
    public const string ContestacaoRespondida = "moderation_appeal_answered";
    public const string ContaBloqueada = "account_blocked";
    public const string ContaLiberada = "account_unblocked";
    public const string MestreSuspenso = "campaign_gm_suspended";
    public const string CampanhaCancelada = "campaign_canceled";
    public const string CampanhaRestaurada = "campaign_restored";
    public const string AvisoGeral = "announcement";
}

public enum EnvioPorEmail
{
    Nenhum,

    /// <summary>
    /// Pela fila (Hangfire), com novas tentativas.
    /// </summary>
    Fila,

    /// <summary>
    /// Na hora, sem fila: o e-mail leva token, e o token não pode ficar gravado nas tabelas da fila.
    /// </summary>
    Direto,
}

public sealed record CanaisDaNotificacao(bool Sininho, EnvioPorEmail Email);

/// <summary>
/// Canal de cada tipo de notificação, num lugar só (a matriz de "Notificações" do documento do projeto).
/// O nº 8 (amigo removido) não tem tipo: ninguém é avisado.
/// </summary>
public static class MatrizDeNotificacoes
{
    private static readonly Dictionary<string, CanaisDaNotificacao> Canais = new()
    {
        [TiposDeNotificacao.BoasVindas] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.RedefinicaoDeSenha] = new(Sininho: false, EnvioPorEmail.Direto),
        [TiposDeNotificacao.SenhaAlterada] = new(Sininho: false, EnvioPorEmail.Fila),
        [TiposDeNotificacao.EmailAlterado] = new(Sininho: false, EnvioPorEmail.Fila),
        [TiposDeNotificacao.ConfirmacaoDeEmail] = new(Sininho: false, EnvioPorEmail.Direto),
        [TiposDeNotificacao.ContaExcluida] = new(Sininho: false, EnvioPorEmail.Fila),
        [TiposDeNotificacao.AmizadeRecebida] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.AmizadeAceita] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.AmizadeRecusada] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.CampanhaEditada] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.CampanhaExcluida] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.ConviteRecebido] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.ConviteAceito] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.ConviteRecusado] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.ConviteCancelado] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.JogadorEntrou] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.SaidaSolicitada] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.SaidaRespondida] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.RemovidoDaCampanha] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.ConvidadoParaSessao] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.SessaoAlterada] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.SessaoCancelada] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.RemovidoDaSessao] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.RespostaDeSessao] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.ConflitoDeHorario] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.LembreteDe24h] = new(Sininho: false, EnvioPorEmail.Fila),
        [TiposDeNotificacao.LembreteDe1h] = new(Sininho: false, EnvioPorEmail.Fila),
        [TiposDeNotificacao.DocumentoPublicado] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.DocumentoEditado] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.DocumentoCompartilhado] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.MensagemRecebida] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.MencaoNaConversa] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.ChamadaAberta] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.ItemDaOficinaMudou] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.CriacaoDenunciada] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.CriacaoModerada] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.ContestacaoRecebida] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.ContestacaoRespondida] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.ContaBloqueada] = new(Sininho: false, EnvioPorEmail.Fila),
        [TiposDeNotificacao.ContaLiberada] = new(Sininho: false, EnvioPorEmail.Fila),
        [TiposDeNotificacao.MestreSuspenso] = new(Sininho: true, EnvioPorEmail.Nenhum),
        [TiposDeNotificacao.CampanhaCancelada] = new(Sininho: true, EnvioPorEmail.Fila),
        [TiposDeNotificacao.CampanhaRestaurada] = new(Sininho: true, EnvioPorEmail.Fila),
        // Nunca por e-mail: vai para todas as contas, e o Gmail aceita umas 500 mensagens por dia.
        [TiposDeNotificacao.AvisoGeral] = new(Sininho: true, EnvioPorEmail.Nenhum),
    };

    public static CanaisDaNotificacao CanaisDe(string tipo) =>
        Canais.TryGetValue(tipo, out var canais)
            ? canais
            : throw new ArgumentException($"Tipo de notificação desconhecido: \"{tipo}\".", nameof(tipo));
}
