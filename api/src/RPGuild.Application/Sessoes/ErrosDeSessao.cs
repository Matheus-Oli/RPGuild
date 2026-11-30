using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;

namespace RPGuild.Application.Sessoes;

public static class ErrosDeSessao
{
    public static readonly Erro SessaoNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Sessão não encontrada", "A sessão não existe ou você não participa da campanha dela.");

    public static readonly Erro SessaoCancelada = new(
        TipoErro.Conflito, "Sessão cancelada", "Esta sessão foi cancelada e não pode mais ser alterada nem respondida.");

    public static readonly Erro SessaoPassada = new(
        TipoErro.Conflito, "Sessão já aconteceu", "Esta sessão já passou e não aceita mais respostas.");

    public static readonly Erro SoOConvidado = new(
        TipoErro.Proibido, "Só quem foi convidado", "Só quem foi convidado para a sessão pode responder.");

    public static readonly Erro MudouAoMesmoTempo = new(
        TipoErro.Conflito, "A sessão mudou", "A sessão foi alterada ao mesmo tempo por outra requisição. Carregue de novo e tente outra vez.");

    /// <summary>
    /// 400 com os recusados na extensão "convidados": [{userId, motivo}], o mesmo formato dos convites de campanha.
    /// </summary>
    public static Erro ConvidadosInvalidos(IReadOnlyList<ConvidadoInvalido> invalidos) => new(
        TipoErro.Validacao,
        "Convidados inválidos",
        "Só dá para convidar jogadores da campanha. O mestre não é convidado: ele já está na sessão.",
        new Dictionary<string, object> { [ErrosDeConvite.ExtensaoConvidados] = invalidos });
}

public static class MotivosDeConvidadoDaSessao
{
    /// <summary>É o mestre da campanha (ele não é convidado).</summary>
    public const string Mestre = MotivosDeConvite.Mestre;

    /// <summary>Não é jogador da campanha.</summary>
    public const string NaoJogador = "nao_jogador";
}

/// <summary>
/// O banco recusou a gravação porque os convites da sessão mudaram ao mesmo tempo: o mesmo convidado entrou duas vezes
/// (PK de session_invites) ou um convite que ia ser alterado ou removido já tinha saído.
/// </summary>
public sealed class SessaoMudouAoMesmoTempoException(Exception inner)
    : Exception("Os convites da sessão mudaram ao mesmo tempo.", inner);
