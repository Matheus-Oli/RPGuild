namespace RPGuild.Application.Notificacoes;

/// <summary>
/// Os tipos como ficam gravados em notifications.tipo. O front monta o texto a partir do tipo e dos dados.
/// </summary>
public static class TiposDeNotificacao
{
    public const string BoasVindas = "boas_vindas";
    public const string RedefinicaoDeSenha = "redefinicao_senha";
    public const string SenhaAlterada = "senha_alterada";
    public const string EmailAlterado = "email_alterado";
    public const string ConfirmacaoDeEmail = "confirmacao_email";
    public const string AmizadeRecebida = "amizade_recebida";
    public const string AmizadeAceita = "amizade_aceita";
    public const string AmizadeRecusada = "amizade_recusada";
    public const string CampanhaEditada = "campanha_editada";
    public const string CampanhaExcluida = "campanha_excluida";
    public const string ConviteRecebido = "convite_recebido";
    public const string ConviteAceito = "convite_aceito";
    public const string ConviteRecusado = "convite_recusado";
    public const string ConviteCancelado = "convite_cancelado";
    public const string JogadorEntrou = "jogador_entrou";
    public const string SaidaSolicitada = "saida_solicitada";
    public const string SaidaRespondida = "saida_respondida";
    public const string RemovidoDaCampanha = "removido_da_campanha";
    public const string ConvidadoParaSessao = "sessao_convite";
    public const string SessaoAlterada = "sessao_alterada";
    public const string SessaoCancelada = "sessao_cancelada";
    public const string RemovidoDaSessao = "sessao_removido";
    public const string RespostaDeSessao = "sessao_resposta";
    public const string ConflitoDeHorario = "sessao_conflito";
    public const string LembreteDe24h = "sessao_lembrete_24h";
    public const string LembreteDe1h = "sessao_lembrete_1h";
    public const string DocumentoPublicado = "documento_publicado";
    public const string DocumentoEditado = "documento_editado";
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
    };

    public static CanaisDaNotificacao CanaisDe(string tipo) =>
        Canais.TryGetValue(tipo, out var canais)
            ? canais
            : throw new ArgumentException($"Tipo de notificação desconhecido: \"{tipo}\".", nameof(tipo));
}
