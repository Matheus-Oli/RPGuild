using System.Text.Json.Serialization;

namespace RPGuild.Application.Notificacoes;

/// <summary>
/// O que aconteceu, com o que cada canal precisa. Nos tipos com sininho, as propriedades viram os `dados`
/// (JSON em camelCase) gravados na notificação, com os nomes de agora. Nos tipos só de e-mail, servem para montar
/// a mensagem e não são gravadas em lugar nenhum.
/// </summary>
public abstract record Aviso([property: JsonIgnore] string Tipo);

/// <summary>
/// Um aviso preparado para mandar depois (ex.: só depois de confirmar uma transação).
/// </summary>
public sealed record AvisoParaEnviar(Guid UserId, Aviso Aviso);

/// <summary>Nº 1.</summary>
public sealed record BoasVindas() : Aviso(TiposDeNotificacao.BoasVindas);

/// <summary>Nº 2. Leva o token no link: sai direto, sem fila.</summary>
public sealed record RedefinicaoDeSenha(string Link) : Aviso(TiposDeNotificacao.RedefinicaoDeSenha);

/// <summary>Nº 3.</summary>
public sealed record SenhaAlterada() : Aviso(TiposDeNotificacao.SenhaAlterada);

/// <summary>Nº 4. Vai para o e-mail antigo (emailDestino).</summary>
public sealed record EmailAlterado(string EmailNovo) : Aviso(TiposDeNotificacao.EmailAlterado);

/// <summary>Confirmação do e-mail novo (emailDestino). Leva o token no link: sai direto, sem fila.</summary>
public sealed record ConfirmacaoDeEmail(string Link) : Aviso(TiposDeNotificacao.ConfirmacaoDeEmail);

/// <summary>Só e-mail, para o endereço que a conta tinha, depois de ela ser excluída.</summary>
public sealed record ContaExcluida() : Aviso(TiposDeNotificacao.ContaExcluida);

/// <summary>Nº 5, para o destinatário do pedido.</summary>
public sealed record AmizadeRecebida([property: JsonPropertyName("friendRequestId")] Guid PedidoId, Guid DeUserId, string DeNome, string DeNick)
    : Aviso(TiposDeNotificacao.AmizadeRecebida);

/// <summary>Nº 6, para quem enviou o pedido (ou criou o link de amizade), com quem aceitou.</summary>
/// <param name="PeloLink">Aceitou abrindo o link de convite. Só é gravado quando é true.</param>
public sealed record AmizadeAceita(
    Guid UserId,
    string Nome,
    string Nick,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)] bool PeloLink = false)
    : Aviso(TiposDeNotificacao.AmizadeAceita);

/// <summary>Nº 7, para quem enviou o pedido, com quem recusou.</summary>
public sealed record AmizadeRecusada(Guid UserId, string Nome, string Nick) : Aviso(TiposDeNotificacao.AmizadeRecusada);

/// <summary>Nº 14, para o mestre, com o jogador que pediu para sair e a mensagem dele (ou null).</summary>
public sealed record SaidaSolicitada([property: JsonPropertyName("leaveRequestId")] Guid PedidoId, Guid CampanhaId, string CampanhaNome, Guid UserId, string Nome, string Nick, string? Mensagem)
    : Aviso(TiposDeNotificacao.SaidaSolicitada);

/// <summary>
/// Nº 15, para o jogador: o pedido de saída foi aprovado (na remoção) ou recusado. O motivo só vem na recusa, se o mestre
/// escreveu.
/// </summary>
/// <param name="Resultado">aprovada ou recusada.</param>
public sealed record SaidaRespondida([property: JsonPropertyName("leaveRequestId")] Guid PedidoId, Guid CampanhaId, string CampanhaNome, string Resultado, string? Motivo)
    : Aviso(TiposDeNotificacao.SaidaRespondida);

/// <summary>Nº 16, para o jogador que o mestre removeu sem ter pedido.</summary>
public sealed record RemovidoDaCampanha(Guid CampanhaId, string CampanhaNome, string MestreNome)
    : Aviso(TiposDeNotificacao.RemovidoDaCampanha);

/// <summary>Nº 17, para os jogadores, com o nome depois da edição.</summary>
public sealed record CampanhaEditada(Guid CampanhaId, string CampanhaNome) : Aviso(TiposDeNotificacao.CampanhaEditada);

/// <summary>Nº 18, para os jogadores. Sem o id: a campanha não existe mais.</summary>
public sealed record CampanhaExcluida(string CampanhaNome, string MestreNome) : Aviso(TiposDeNotificacao.CampanhaExcluida);

/// <summary>Nº 9, para o convidado, com o mestre de agora.</summary>
public sealed record ConviteRecebido(Guid ConviteId, Guid CampanhaId, string CampanhaNome, string MestreNome, string MestreNick)
    : Aviso(TiposDeNotificacao.ConviteRecebido);

/// <summary>Nº 10, para o mestre, com quem aceitou.</summary>
public sealed record ConviteAceito(Guid ConviteId, Guid CampanhaId, string CampanhaNome, Guid UserId, string Nome, string Nick)
    : Aviso(TiposDeNotificacao.ConviteAceito);

/// <summary>
/// Nº 13, para os outros jogadores, com quem entrou. O mestre só recebe quando a pessoa entrou pelo link (no convite, ele
/// recebe o nº 10).
/// </summary>
public sealed record JogadorEntrou(Guid CampanhaId, string CampanhaNome, Guid UserId, string Nome, string Nick)
    : Aviso(TiposDeNotificacao.JogadorEntrou);

/// <summary>Nº 11, para o mestre, com quem recusou.</summary>
public sealed record ConviteRecusado(Guid ConviteId, Guid CampanhaId, string CampanhaNome, Guid UserId, string Nome, string Nick)
    : Aviso(TiposDeNotificacao.ConviteRecusado);

/// <summary>
/// Nº 12, para o convidado: o mestre cancelou, a amizade foi desfeita ou a campanha foi excluída.
/// </summary>
public sealed record ConviteCancelado(Guid CampanhaId, string CampanhaNome) : Aviso(TiposDeNotificacao.ConviteCancelado);

/// <summary>Nº 19, para o convidado (na criação ou quando entra no PUT de convidados), com o mestre de agora.</summary>
public sealed record ConvidadoParaSessao(
    Guid SessaoId, string Titulo, Guid CampanhaId, string CampanhaNome, string MestreNome, string MestreNick, DateTimeOffset Inicio, int DuracaoMin)
    : Aviso(TiposDeNotificacao.ConvidadoParaSessao);

/// <summary>Nº 20, para os convidados, com o título, o início e a duração depois da mudança.</summary>
public sealed record SessaoAlterada(Guid SessaoId, string Titulo, Guid CampanhaId, string CampanhaNome, DateTimeOffset Inicio, int DuracaoMin)
    : Aviso(TiposDeNotificacao.SessaoAlterada);

/// <summary>Nº 21, para os convidados.</summary>
public sealed record SessaoCancelada(Guid SessaoId, string Titulo, Guid CampanhaId, string CampanhaNome, DateTimeOffset Inicio, int DuracaoMin)
    : Aviso(TiposDeNotificacao.SessaoCancelada);

/// <summary>Nº 22, para quem saiu da lista no PUT de convidados.</summary>
public sealed record RemovidoDaSessao(Guid SessaoId, string Titulo, Guid CampanhaId, string CampanhaNome, DateTimeOffset Inicio, int DuracaoMin)
    : Aviso(TiposDeNotificacao.RemovidoDaSessao);

/// <summary>Nº 23, para o mestre, com quem respondeu e a resposta (vou, nao_vou ou talvez).</summary>
public sealed record RespostaDeSessao(
    Guid SessaoId,
    string Titulo,
    Guid CampanhaId,
    string CampanhaNome,
    DateTimeOffset Inicio,
    int DuracaoMin,
    Guid UserId,
    string Nome,
    string Nick,
    string Status,
    string? Motivo)
    : Aviso(TiposDeNotificacao.RespostaDeSessao);

/// <summary>Nº 26, para o próprio usuário: esta sessão se sobrepõe a outra dele. Um aviso por sessão em conflito.</summary>
public sealed record ConflitoDeHorario(
    Guid SessaoId,
    string Titulo,
    Guid CampanhaId,
    string CampanhaNome,
    DateTimeOffset Inicio,
    int DuracaoMin,
    Guid ConflitoComId,
    string ConflitoComTitulo,
    Guid ConflitoComCampanhaId,
    string ConflitoComCampanhaNome,
    DateTimeOffset ConflitoComInicio,
    int ConflitoComDuracaoMin)
    : Aviso(TiposDeNotificacao.ConflitoDeHorario);

/// <summary>Nº 24, só e-mail, para os convidados com vou ou talvez na hora do envio.</summary>
public sealed record LembreteDe24h(Guid SessaoId, string Titulo, Guid CampanhaId, string CampanhaNome, DateTimeOffset Inicio, int DuracaoMin)
    : Aviso(TiposDeNotificacao.LembreteDe24h);

/// <summary>Nº 25, só e-mail, para os convidados com vou ou talvez na hora do envio.</summary>
public sealed record LembreteDe1h(Guid SessaoId, string Titulo, Guid CampanhaId, string CampanhaNome, DateTimeOffset Inicio, int DuracaoMin)
    : Aviso(TiposDeNotificacao.LembreteDe1h);

/// <summary>Nº 28, para os membros menos o autor: o documento ficou público pela primeira vez.</summary>
/// <param name="Nome">O autor.</param>
public sealed record DocumentoPublicado(Guid DocumentoId, string Titulo, Guid CampanhaId, string CampanhaNome, string Nome, string Nick)
    : Aviso(TiposDeNotificacao.DocumentoPublicado);

/// <summary>Nº 29, para os membros menos o autor: o documento público foi editado (no máximo um aviso por hora).</summary>
/// <param name="Nome">O autor.</param>
public sealed record DocumentoEditado(Guid DocumentoId, string Titulo, Guid CampanhaId, string CampanhaNome, string Nome, string Nick)
    : Aviso(TiposDeNotificacao.DocumentoEditado);

/// <summary>Para o jogador que o dono acabou de escolher para ver um documento privado.</summary>
/// <param name="Nome">O autor.</param>
public sealed record DocumentoCompartilhado(Guid DocumentoId, string Titulo, Guid CampanhaId, string CampanhaNome, string Nome, string Nick)
    : Aviso(TiposDeNotificacao.DocumentoCompartilhado);

/// <summary>Para quem tem mensagem não lida numa conversa privada: um aviso por conversa, até a pessoa ler.</summary>
/// <param name="GrupoNome">Null na conversa de dois.</param>
/// <param name="Nome">Quem escreveu a que gerou o aviso.</param>
public sealed record MensagemRecebida(
    [property: JsonPropertyName(MensagemRecebida.ChaveDaConversa)] Guid ConversaId,
    [property: JsonPropertyName("groupName")] string? GrupoNome,
    Guid UserId,
    string Nome,
    string Nick)
    : Aviso(TiposDeNotificacao.MensagemRecebida)
{
    /// <summary>Por ela o aviso é achado de novo quando a pessoa lê a conversa.</summary>
    public const string ChaveDaConversa = "conversationId";
}

/// <summary>Para quem foi mencionado com @ numa conversa e ainda não leu, mesmo com ela silenciada.</summary>
/// <param name="GrupoNome">Null na conversa de dois.</param>
/// <param name="Nome">Quem mencionou.</param>
public sealed record MencaoNaConversa(
    [property: JsonPropertyName(MensagemRecebida.ChaveDaConversa)] Guid ConversaId,
    [property: JsonPropertyName("groupName")] string? GrupoNome,
    Guid UserId,
    string Nome,
    string Nick)
    : Aviso(TiposDeNotificacao.MencaoNaConversa);

/// <summary>Para os outros membros, quando alguém abre a chamada de voz da campanha. Some quando a chamada acaba.</summary>
public sealed record ChamadaAberta(
    [property: JsonPropertyName(ChamadaAberta.ChaveDaCampanha)] Guid CampanhaId, string CampanhaNome, Guid UserId, string Nome, string Nick)
    : Aviso(TiposDeNotificacao.ChamadaAberta)
{
    /// <summary>Por ela o aviso é achado de novo quando a chamada acaba.</summary>
    public const string ChaveDaCampanha = "campaignId";
}

/// <summary>Para quem salvou uma criação da oficina que o autor mudou. Não repete até a pessoa atualizar a cópia.</summary>
/// <param name="Titulo">O nome da criação na cópia salva.</param>
/// <param name="Nome">O autor.</param>
public sealed record ItemDaOficinaMudou(string Titulo, string Nome, string Nick)
    : Aviso(TiposDeNotificacao.ItemDaOficinaMudou);

/// <summary>Para os administradores: a primeira denúncia aberta de uma criação da oficina.</summary>
/// <param name="Titulo">O nome da criação.</param>
public sealed record CriacaoDenunciadaAviso(string Titulo) : Aviso(TiposDeNotificacao.CriacaoDenunciada);

/// <summary>Para o autor: a administração advertiu ou tirou a criação do ar. Nunca diz quem denunciou.</summary>
/// <param name="Acao">warn ou remove.</param>
/// <param name="Comentario">Só no e-mail e na página da decisão.</param>
public sealed record CriacaoModerada(
    [property: JsonPropertyName("decisionId")] Guid DecisaoId,
    string Titulo,
    string Acao,
    string Motivo,
    [property: JsonIgnore] string Comentario)
    : Aviso(TiposDeNotificacao.CriacaoModerada);

/// <summary>Para os administradores: o autor não concordou com uma decisão.</summary>
/// <param name="Titulo">O nome da criação.</param>
public sealed record ContestacaoRecebida(string Titulo) : Aviso(TiposDeNotificacao.ContestacaoRecebida);

/// <summary>Para o autor: a resposta da contestação.</summary>
/// <param name="Acao">A da decisão contestada: warn ou remove.</param>
/// <param name="Comentario">Só no e-mail e na página da decisão.</param>
public sealed record ContestacaoRespondida(
    [property: JsonPropertyName("decisionId")] Guid DecisaoId,
    string Titulo,
    string Acao,
    [property: JsonPropertyName("accepted")] bool Aceita,
    [property: JsonIgnore] string? Comentario)
    : Aviso(TiposDeNotificacao.ContestacaoRespondida);

/// <summary>Só e-mail, para a pessoa: a administração suspendeu ou baniu a conta.</summary>
/// <param name="Ate">Null: banida.</param>
public sealed record ContaBloqueada(DateTimeOffset? Ate, string Motivo) : Aviso(TiposDeNotificacao.ContaBloqueada);

/// <summary>Só e-mail, para a pessoa: a administração desfez a suspensão ou o banimento.</summary>
public sealed record ContaLiberada() : Aviso(TiposDeNotificacao.ContaLiberada);

/// <summary>Para os jogadores: o mestre foi suspenso. Nunca diz o motivo.</summary>
public sealed record MestreSuspenso(
    Guid CampanhaId, string CampanhaNome, string MestreNome, [property: JsonPropertyName("until")] DateTimeOffset Ate)
    : Aviso(TiposDeNotificacao.MestreSuspenso);

/// <summary>Para os jogadores: o mestre foi banido e a campanha, cancelada. Nunca diz o motivo.</summary>
/// <param name="Prazo">Até quando dá para baixar o que estava nela.</param>
public sealed record CampanhaCancelada(
    Guid CampanhaId, string CampanhaNome, string MestreNome, [property: JsonPropertyName("deadline")] DateTimeOffset Prazo)
    : Aviso(TiposDeNotificacao.CampanhaCancelada);

/// <summary>Para os jogadores: o banimento foi desfeito e a campanha voltou.</summary>
public sealed record CampanhaRestaurada(Guid CampanhaId, string CampanhaNome, string MestreNome)
    : Aviso(TiposDeNotificacao.CampanhaRestaurada);

/// <summary>Para todas as contas: um recado da administração. O texto fica em /avisos/{id}.</summary>
public sealed record AvisoGeralPublicado([property: JsonPropertyName(AvisoGeralPublicado.ChaveDoAviso)] Guid AvisoId, string Titulo)
    : Aviso(TiposDeNotificacao.AvisoGeral)
{
    /// <summary>Por ela as notificações são achadas de novo quando o aviso é lido, editado ou retirado.</summary>
    public const string ChaveDoAviso = "announcementId";
}
