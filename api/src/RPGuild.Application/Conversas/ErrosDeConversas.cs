using RPGuild.Application.Comum;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

public static class ErrosDeConversas
{
    // Também para quem não participa: não revela que a conversa existe.
    public static readonly Erro ConversaNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Conversa não encontrada", "Essa conversa não existe ou você não faz parte dela.");

    public static readonly Erro MensagemNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Mensagem não encontrada", "Essa mensagem não existe ou não é sua.");

    public static readonly Erro NaoSaoAmigos = new(
        TipoErro.Proibido, "Vocês não são amigos", "Só dá para mandar mensagem para quem está na sua Taberna.");

    public static readonly Erro ChatDesligado = new(
        TipoErro.Proibido, "Chat desligado", "O mestre desligou o chat desta campanha.");

    public static readonly Erro SoAmigosNoGrupo = new(
        TipoErro.Proibido, "Só amigos no grupo", "Você só pode colocar no grupo quem está na sua Taberna.");

    public static readonly Erro SoODono = new(
        TipoErro.Proibido, "Só quem criou o grupo", "Só quem administra o grupo pode fazer isso.");

    public static readonly Erro GrupoCheio = new(
        TipoErro.Conflito, "Grupo cheio", $"Um grupo pode ter até {Conversa.MaximoDeMembros} pessoas.");

    public static readonly Erro MembrosMudaram = new(
        TipoErro.Conflito, "O grupo mudou", "Os membros do grupo mudaram agora há pouco. Tente de novo.");

    public static readonly Erro MembroNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Membro não encontrado", "Essa pessoa não está no grupo.");

    public static readonly Erro FotoDeFora = new(
        TipoErro.Validacao, "Foto inválida", "Envie a foto pelo site.");

    public static readonly Erro MensagemVazia = new(
        TipoErro.Validacao, "Mensagem vazia", "Escreva uma mensagem.");

    public static readonly Erro CitacaoNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Mensagem não encontrada", "A mensagem que você está respondendo não existe mais.");

    public static readonly Erro CartaoIndisponivel = new(
        TipoErro.NaoEncontrado, "Não deu para mandar", "Isso não existe mais ou não pode ser mandado nesta conversa.");

    public static readonly Erro MuitasFixadas = new(
        TipoErro.Conflito, "Muitas mensagens fixadas", $"Uma conversa pode ter até {MensagensService.MaximoDeFixadas} mensagens fixadas.");

    public static readonly Erro EnqueteSoNaCampanha = new(
        TipoErro.Validacao, "Só no chat da campanha", "A votação do melhor dia só existe no chat da campanha.");

    public static readonly Erro DatasForaDoPrazo = new(
        TipoErro.Validacao, "Data inválida", "Escolha datas de agora até daqui a um ano.");

    public static readonly Erro EnqueteEncerrada = new(
        TipoErro.Conflito, "Votação encerrada", "Essa votação já foi encerrada.");

    public static readonly Erro SoQuemAbriuAEnquete = new(
        TipoErro.Proibido, "Só quem abriu a votação", "Só quem abriu a votação ou o mestre pode fazer isso.");

    public static Erro Espere(int segundos) => new(
        TipoErro.MuitasRequisicoes,
        "Devagar",
        $"Você mandou muitas mensagens seguidas. Espere {segundos} s.",
        new Dictionary<string, object> { ["code"] = "retry_later", ["retryAfterSeconds"] = segundos });
}
