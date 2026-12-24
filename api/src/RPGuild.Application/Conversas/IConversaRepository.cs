using RPGuild.Application.Notificacoes;
using RPGuild.Application.Taberna;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

public interface IConversaRepository
{
    /// <summary>
    /// As conversas da pessoa, a de atividade mais recente primeiro. Sem as de dois e as de campanha que ainda não têm
    /// mensagem, e sem as das campanhas com o chat desligado.
    /// Com <paramref name="conversaId"/>, só ela (e aí mesmo vazia).
    /// </summary>
    Task<IReadOnlyList<ConversaDaLista>> ListarAsync(Guid userId, Guid? conversaId, CancellationToken cancellationToken);

    /// <summary>
    /// A conversa, se a pessoa participa dela; senão, null.
    /// </summary>
    Task<Conversa?> BuscarAsync(Guid conversaId, Guid userId, CancellationToken cancellationToken);

    Task<Conversa?> BuscarDoParAsync(Guid a, Guid b, CancellationToken cancellationToken);

    Task<Conversa?> BuscarDaCampanhaAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// O mestre não desligou o chat nas regras da mesa.
    /// </summary>
    Task<bool> ChatLigadoAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// Quem está na conversa, por ordem de entrada.
    /// </summary>
    Task<IReadOnlyList<ParticipanteDaConversa>> ParticipantesAsync(Guid conversaId, CancellationToken cancellationToken);

    /// <summary>
    /// As mensagens a partir de <paramref name="desde"/> (a entrada da pessoa), das mais novas para as mais antigas.
    /// </summary>
    Task<IReadOnlyList<MensagemDaLista>> MensagensAsync(
        Guid conversaId, DateTimeOffset desde, CursorDeNotificacoes? apos, int quantidade, CancellationToken cancellationToken);

    Task<MensagemDaConversa?> BuscarMensagemAsync(Guid conversaId, Guid mensagemId, CancellationToken cancellationToken);

    /// <summary>
    /// A mensagem, rastreada, com quem a escreveu.
    /// </summary>
    Task<MensagemDaLista?> BuscarComAutorAsync(Guid conversaId, Guid mensagemId, CancellationToken cancellationToken);

    Task<IReadOnlyList<MensagemDaLista>> MensagensPorIdAsync(IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken);

    /// <summary>
    /// Quantas mensagens há de <paramref name="desde"/> em diante e antes do cursor.
    /// </summary>
    Task<int> ContarAsync(Guid conversaId, DateTimeOffset desde, CursorDeNotificacoes? apos, CancellationToken cancellationToken);

    /// <summary>
    /// As mensagens cujo texto casa com a expressão (<see cref="BuscaSemAcento"/>), das mais novas para as mais antigas.
    /// </summary>
    Task<IReadOnlyList<MensagemDaLista>> ProcurarAsync(
        Guid conversaId,
        DateTimeOffset desde,
        string padrao,
        CursorDeNotificacoes? apos,
        int quantidade,
        CancellationToken cancellationToken);

    /// <summary>
    /// As fixadas a partir de <paramref name="desde"/>, a fixada por último primeiro.
    /// </summary>
    Task<IReadOnlyList<MensagemDaLista>> FixadasAsync(Guid conversaId, DateTimeOffset desde, CancellationToken cancellationToken);

    Task<int> ContarFixadasAsync(Guid conversaId, CancellationToken cancellationToken);

    /// <summary>
    /// As reações das mensagens, na ordem em que foram postas.
    /// </summary>
    Task<IReadOnlyList<ReacaoDaLista>> ReacoesAsync(IReadOnlyCollection<Guid> mensagemIds, CancellationToken cancellationToken);

    Task<ReacaoDaMensagem?> BuscarReacaoAsync(Guid mensagemId, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga as reações e os votos da mensagem.
    /// </summary>
    Task ApagarReacoesAsync(Guid mensagemId, CancellationToken cancellationToken);

    /// <summary>
    /// Os votos de quem ainda está na conversa.
    /// </summary>
    Task<IReadOnlyList<VotoDaLista>> VotosAsync(IReadOnlyCollection<Guid> mensagemIds, CancellationToken cancellationToken);

    Task<VotoNaEnquete?> BuscarVotoAsync(Guid mensagemId, Guid userId, int opcao, CancellationToken cancellationToken);

    /// <summary>
    /// Dos nicks (normalizados), os ids de quem participa da conversa.
    /// </summary>
    Task<IReadOnlyList<Guid>> MencionadosAsync(Guid conversaId, IReadOnlyCollection<string> nicks, CancellationToken cancellationToken);

    /// <summary>
    /// O apelido que cada um dos <paramref name="por"/> deu à pessoa. Sem quem não deu.
    /// </summary>
    Task<IReadOnlyDictionary<Guid, string>> ApelidosDadosAAsync(
        Guid userId, IReadOnlyCollection<Guid> por, CancellationToken cancellationToken);

    /// <summary>
    /// A mensagem de texto mais nova que não foi apagada.
    /// </summary>
    Task<MensagemDaConversa?> UltimaDeTextoAsync(Guid conversaId, CancellationToken cancellationToken);

    Task<int> ContarDoAutorAsync(Guid conversaId, Guid autorId, DateTimeOffset desde, CancellationToken cancellationToken);

    /// <summary>
    /// Dos ids dados, os que são amigos da pessoa.
    /// </summary>
    Task<IReadOnlySet<Guid>> AmigosEntreAsync(Guid userId, IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken);

    Task<IReadOnlyList<Guid>> IdsDosGruposAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga as conversas de dois da pessoa, com as mensagens. Devolve com quem elas eram.
    /// </summary>
    Task<IReadOnlyList<(Guid ConversaId, Guid Outro)>> ApagarAsDeDoisAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga, de todas as conversas, as mensagens criadas antes do instante. Devolve os paths das fotos delas.
    /// </summary>
    Task<IReadOnlyList<string>> ApagarMensagensAntesDeAsync(DateTimeOffset limite, CancellationToken cancellationToken);

    /// <summary>
    /// Os paths das fotos da conversa, com a do grupo.
    /// </summary>
    Task<IReadOnlyList<string>> FotosDaConversaAsync(Guid conversaId, CancellationToken cancellationToken);

    /// <summary>
    /// Os paths das fotos que somem com a conta: as que a pessoa mandou, as das conversas de dois dela e as dos grupos em que só
    /// ela sobrou.
    /// </summary>
    Task<IReadOnlyList<string>> FotosDaContaAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Dos paths dados, os que alguma mensagem ou grupo ainda usa.
    /// </summary>
    Task<IReadOnlySet<string>> FotosEmUsoAsync(IReadOnlyCollection<string> paths, CancellationToken cancellationToken);

    void Adicionar(Conversa conversa);

    void Adicionar(ParticipanteDaConversa participante);

    void Adicionar(MensagemDaConversa mensagem);

    void Adicionar(ReacaoDaMensagem reacao);

    void Adicionar(VotoNaEnquete voto);

    void Remover(VotoNaEnquete voto);

    void Remover(ReacaoDaMensagem reacao);

    void Remover(Conversa conversa);

    void Remover(ParticipanteDaConversa participante);

    /// <summary>
    /// Devolve false (e esquece o que ia gravar) se a mesma coisa acabou de ser gravada por outra requisição: a conversa do par, o
    /// mesmo membro no grupo ou a reação da pessoa.
    /// </summary>
    Task<bool> SalvarAsync(CancellationToken cancellationToken);
}

public sealed record MembroDaLista(PessoaDaLista Pessoa, DateTimeOffset? LidaAte);

/// <param name="Dados">
/// O dado e a bandeja que o autor usa hoje, para a rolagem mandada antes de a mensagem guardar os dela. Null onde não faz
/// falta (a mensagem recém-escrita e a lista de conversas).
/// </param>
public sealed record MensagemDaLista(MensagemDaConversa Mensagem, PessoaDaLista Autor, DadoEBandeja? Dados = null);

/// <param name="CorDoDado">Id de cor pronta ou o dado personalizado; null = o padrão do front.</param>
/// <param name="CorDaBandeja">Null = a bandeja padrão do front.</param>
public sealed record DadoEBandeja(string? CorDoDado, string? CorDaBandeja);

public sealed record ReacaoDaLista(Guid MensagemId, string Emoji, PessoaDaLista Pessoa);

public sealed record VotoDaLista(Guid MensagemId, int Opcao, string Resposta, Guid UserId, string Nome);

/// <param name="Mencionada">Alguma das não lidas menciona a pessoa.</param>
public sealed record ConversaDaLista(
    Conversa Conversa,
    ParticipanteDaConversa Eu,
    IReadOnlyList<MembroDaLista> Membros,
    MensagemDaLista? Ultima,
    int NaoLidas,
    bool Mencionada,
    bool SaoAmigos,
    string? NomeDaCampanha);
