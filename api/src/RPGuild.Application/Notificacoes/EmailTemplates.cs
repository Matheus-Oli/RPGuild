using RPGuild.Application.Contas;
using RPGuild.Application.Sessoes;
using RPGuild.Domain.Moderacao;

namespace RPGuild.Application.Notificacoes;

/// <summary>
/// Todos os textos de e-mail do RPGuild, em texto simples.
/// </summary>
public static class EmailTemplates
{
    private const string Assinatura = "Nos vemos na mesa,\nRPGuild";

    public static EmailMessage BoasVindas(string nome, string email) => new(
        email,
        "Boas-vindas ao RPGuild",
        $"""
        Olá, {nome}!

        Sua conta no RPGuild foi criada. Agora é só entrar, chamar os amigos para a Taberna e montar a próxima campanha.

        {Assinatura}
        """);

    public static EmailMessage RedefinicaoDeSenha(string nome, string email, string link) => new(
        email,
        "Redefinição de senha do RPGuild",
        $"""
        Olá, {nome}!

        Recebemos um pedido para redefinir a senha da sua conta. Para escolher uma senha nova, abra o link abaixo:

        {link}

        O link vale por {Duracao(RegrasDeConta.ValidadeDoTokenDeRedefinicao)} e só pode ser usado uma vez.
        Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.

        {Assinatura}
        """);

    public static EmailMessage ConfirmacaoDeNovoEmail(string nome, string novoEmail, string link) => new(
        novoEmail,
        "Confirme seu novo e-mail no RPGuild",
        $"""
        Olá, {nome}!

        Recebemos um pedido para trocar o e-mail da sua conta no RPGuild para este endereço. Para confirmar, abra o link abaixo:

        {link}

        O link vale por {Duracao(RegrasDeConta.ValidadeDoTokenDeTrocaDeEmail)} e só pode ser usado uma vez. Até lá, o e-mail da conta continua o antigo.
        Se não foi você que pediu, ignore este e-mail: nada muda.

        {Assinatura}
        """);

    // Vai para o endereço antigo: se a troca foi de um invasor, é o único jeito de o dono saber.
    public static EmailMessage EmailAlterado(string nome, string emailAntigo, string emailNovo) => new(
        emailAntigo,
        "O e-mail da sua conta no RPGuild foi alterado",
        $"""
        Olá, {nome}!

        O e-mail da sua conta no RPGuild foi alterado para {MascaraDeEmail.Mascarar(emailNovo)}. A partir de agora, o login e os avisos usam o endereço novo, e as outras sessões abertas foram encerradas.

        Se não foi você, alguém pode ter acessado sua conta: responda a este e-mail o quanto antes para recuperarmos o acesso.

        {Assinatura}
        """);

    // Vai depois de a conta sumir, para o endereço que ela tinha.
    public static EmailMessage ContaExcluida(string nome, string email) => new(
        email,
        "Sua conta no RPGuild foi excluída",
        $"""
        Olá, {nome}!

        Sua conta no RPGuild foi excluída, junto com o seu perfil, as suas fichas, os seus documentos e as suas amizades. Você saiu de todas as campanhas em que jogava.

        Se quiser voltar, é só criar uma conta nova. Se não foi você que excluiu, responda a este e-mail.

        {Assinatura}
        """);

    public static EmailMessage SenhaAlterada(string nome, string email, string site) => new(
        email,
        "A senha da sua conta no RPGuild foi alterada",
        $"""
        Olá, {nome}!

        A senha da sua conta no RPGuild acabou de ser alterada, e as outras sessões abertas foram encerradas.

        Se não foi você, redefina a senha agora pelo "Esqueci minha senha" na tela de login: {site}

        {Assinatura}
        """);

    // Aviso nº 5. Leva o @nick de quem pediu, nunca o e-mail.
    public static EmailMessage PedidoDeAmizade(string nome, string email, string nomeDeQuemPediu, string nickDeQuemPediu, string link) => new(
        email,
        $"{nomeDeQuemPediu} te enviou um pedido de amizade no RPGuild",
        $"""
        Olá, {nome}!

        {nomeDeQuemPediu} (@{nickDeQuemPediu}) te enviou um pedido de amizade no RPGuild. Para aceitar ou recusar, abra a Taberna:

        {link}

        {Assinatura}
        """);

    // Aviso nº 9. Leva o @nick do mestre, nunca o e-mail; o link abre o card do convite.
    public static EmailMessage ConviteDeCampanha(
        string nome, string email, string nomeDaCampanha, string nomeDoMestre, string nickDoMestre, string link) => new(
        email,
        $"{nomeDoMestre} te convidou para a campanha {nomeDaCampanha}",
        $"""
        Olá, {nome}!

        {nomeDoMestre} (@{nickDoMestre}) te convidou para jogar a campanha {nomeDaCampanha} no RPGuild. Para ver o convite e responder, abra o link abaixo:

        {link}

        {Assinatura}
        """);

    // Aviso nº 13, para os outros jogadores. Leva o @nick de quem entrou, nunca o e-mail.
    public static EmailMessage JogadorEntrou(
        string nome, string email, string nomeDaCampanha, string nomeDoJogador, string nickDoJogador, string link) => new(
        email,
        $"{nomeDoJogador} entrou na campanha {nomeDaCampanha}",
        $"""
        Olá, {nome}!

        {nomeDoJogador} (@{nickDoJogador}) entrou na campanha {nomeDaCampanha}. Para ver a mesa, abra a campanha:

        {link}

        {Assinatura}
        """);

    // Aviso nº 18. Sem link: a campanha não existe mais.
    public static EmailMessage CampanhaExcluida(string nome, string email, string nomeDaCampanha, string nomeDoMestre) => new(
        email,
        $"A campanha {nomeDaCampanha} foi excluída",
        $"""
        Olá, {nome}!

        {nomeDoMestre} excluiu a campanha {nomeDaCampanha} no RPGuild. Ela não aparece mais na sua lista de campanhas.

        {Assinatura}
        """);

    // Aviso nº 14, para o mestre. Leva o @nick do jogador, nunca o e-mail; o link abre a campanha.
    public static EmailMessage SaidaSolicitada(
        string nome, string email, string nomeDaCampanha, string nomeDoJogador, string nickDoJogador, string? mensagem, string link) => new(
        email,
        $"{nomeDoJogador} pediu para sair da campanha {nomeDaCampanha}",
        $"""
        Olá, {nome}!

        {nomeDoJogador} (@{nickDoJogador}) pediu para sair da campanha {nomeDaCampanha}.{(mensagem is null ? string.Empty : $"\n\nMensagem: {mensagem}")}

        Enquanto você não decide, o jogador continua na mesa. Para remover o jogador ou recusar o pedido, abra a campanha:

        {link}

        {Assinatura}
        """);

    // Aviso nº 15, recusado. O link abre a campanha, onde o jogador continua.
    public static EmailMessage SaidaRecusada(string nome, string email, string nomeDaCampanha, string? motivo, string link) => new(
        email,
        $"Seu pedido para sair da campanha {nomeDaCampanha} foi recusado",
        $"""
        Olá, {nome}!

        O mestre recusou seu pedido para sair da campanha {nomeDaCampanha}. Você continua na mesa.{(motivo is null ? string.Empty : $"\n\nMotivo: {motivo}")}

        {link}

        {Assinatura}
        """);

    // Aviso nº 15, aprovado. Sem link: o jogador não participa mais da campanha.
    public static EmailMessage SaidaAprovada(string nome, string email, string nomeDaCampanha) => new(
        email,
        $"Você saiu da campanha {nomeDaCampanha}",
        $"""
        Olá, {nome}!

        O mestre aprovou seu pedido, e você saiu da campanha {nomeDaCampanha}. Ela não aparece mais na sua lista de campanhas.

        {Assinatura}
        """);

    // Aviso nº 16. Sem link: o jogador não participa mais da campanha.
    public static EmailMessage RemovidoDaCampanha(string nome, string email, string nomeDaCampanha, string nomeDoMestre) => new(
        email,
        $"Você foi removido da campanha {nomeDaCampanha}",
        $"""
        Olá, {nome}!

        {nomeDoMestre} removeu você da campanha {nomeDaCampanha}. Ela não aparece mais na sua lista de campanhas.

        {Assinatura}
        """);

    // Aviso nº 19. Leva o @nick do mestre, nunca o e-mail; o link abre a sessão na agenda.
    public static EmailMessage ConvidadoParaSessao(
        string nome, string email, string titulo, string nomeDaCampanha, string nomeDoMestre, string nickDoMestre, string quando, string link) => new(
        email,
        $"Sessão marcada: {titulo} ({nomeDaCampanha})",
        $"""
        Olá, {nome}!

        {nomeDoMestre} (@{nickDoMestre}) te convidou para a sessão {titulo}, da campanha {nomeDaCampanha}: {quando}.

        Para ver os detalhes e responder se vai, abra a agenda:

        {link}

        {Assinatura}
        """);

    // Aviso nº 20. Sai quando mudam o título, a data, a hora ou a duração; as respostas continuam como estavam.
    public static EmailMessage SessaoAlterada(string nome, string email, string titulo, string nomeDaCampanha, string quando, string link) => new(
        email,
        $"Sessão alterada: {titulo} ({nomeDaCampanha})",
        $"""
        Olá, {nome}!

        O mestre alterou a sessão {titulo}, da campanha {nomeDaCampanha}. Agora ela fica assim: {quando}.

        Sua resposta continua a mesma. Se precisar mudar, abra a agenda:

        {link}

        {Assinatura}
        """);

    // Aviso nº 21.
    public static EmailMessage SessaoCancelada(string nome, string email, string titulo, string nomeDaCampanha, string quando, string link) => new(
        email,
        $"Sessão cancelada: {titulo} ({nomeDaCampanha})",
        $"""
        Olá, {nome}!

        O mestre cancelou a sessão {titulo}, da campanha {nomeDaCampanha}, que estava marcada para {quando}.

        {link}

        {Assinatura}
        """);

    // Aviso nº 22.
    public static EmailMessage RemovidoDaSessao(string nome, string email, string titulo, string nomeDaCampanha, string quando, string link) => new(
        email,
        $"Você saiu da sessão {titulo} ({nomeDaCampanha})",
        $"""
        Olá, {nome}!

        O mestre tirou você da lista de convidados da sessão {titulo}, da campanha {nomeDaCampanha}, marcada para {quando}. Ela não aparece mais na sua agenda.

        {link}

        {Assinatura}
        """);

    // Aviso nº 23, para o mestre. Leva o @nick de quem respondeu, nunca o e-mail.
    public static EmailMessage RespostaDeSessao(
        string nome,
        string email,
        string titulo,
        string nomeDaCampanha,
        string quando,
        string nomeDoJogador,
        string nickDoJogador,
        string resposta,
        string? motivo,
        string link) => new(
        email,
        $"{nomeDoJogador} respondeu \"{RespostaEmTexto(resposta)}\" para {titulo}",
        $"""
        Olá, {nome}!

        {nomeDoJogador} (@{nickDoJogador}) respondeu "{RespostaEmTexto(resposta)}" para a sessão {titulo}, da campanha {nomeDaCampanha} ({quando}).{(motivo is null ? string.Empty : $"\n\nMotivo: {motivo}")}

        Para ver todas as respostas, abra a agenda:

        {link}

        {Assinatura}
        """);

    // Avisos nº 24 e 25, para quem respondeu vou ou talvez. "quandoComeca": "amanhã" ou "daqui a 1 hora".
    public static EmailMessage LembreteDeSessao(
        string nome, string email, string titulo, string nomeDaCampanha, string quandoComeca, string quando, string link) => new(
        email,
        $"Lembrete: {titulo} começa {quandoComeca}",
        $"""
        Olá, {nome}!

        A sessão {titulo}, da campanha {nomeDaCampanha}, começa {quandoComeca}: {quando}.

        Para ver os detalhes ou mudar sua resposta, abra a agenda:

        {link}

        {Assinatura}
        """);

    // Para o autor da criação. Nunca diz quem denunciou. "acao": warn ou remove.
    public static EmailMessage CriacaoModerada(
        string nome, string email, string criacao, string acao, string motivo, string comentario, string link) => new(
        email,
        acao == AcoesDaDecisao.TirarDoAr
            ? $"Sua criação {criacao} saiu do ar no RPGuild"
            : $"Aviso sobre a sua criação {criacao} no RPGuild",
        $"""
        Olá, {nome}!

        A sua criação {criacao}, da oficina, foi denunciada. A administração do RPGuild analisou e {(acao == AcoesDaDecisao.TirarDoAr ? "decidiu tirá-la do ar" : "decidiu mandar este aviso")}.

        Motivo: {MotivoEmTexto(motivo)}.

        O que a administração escreveu:

        {comentario}

        {(acao == AcoesDaDecisao.TirarDoAr
            ? "E agora? Ela não aparece mais na Comunidade nem abre pelo link, e não pode ser publicada de novo. Ela continua na sua oficina, só para você, e quem já tinha salvado fica com a cópia."
            : "E agora? A criação continua no ar, e você não precisa responder. Se acontecer de novo, ela pode sair do ar.")}

        Se você não concorda, pode contestar uma vez, por este link:

        {link}

        {Assinatura}
        """);

    // A resposta da contestação, para o autor. "acao" é a da decisão contestada.
    public static EmailMessage ContestacaoRespondida(
        string nome, string email, string criacao, string acao, bool aceita, string? comentario, string link) => new(
        email,
        aceita ? $"Sua contestação sobre {criacao} foi aceita" : $"Sua contestação sobre {criacao} não foi aceita",
        $"""
        Olá, {nome}!

        A administração do RPGuild leu a sua contestação sobre a criação {criacao} e {(aceita ? "concordou com você" : "manteve a decisão")}. {(acao, aceita) switch
        {
            (AcoesDaDecisao.TirarDoAr, true) => "Se ela ainda está na sua oficina, voltou ao ar como estava antes.",
            (AcoesDaDecisao.TirarDoAr, false) => "Ela continua fora do ar.",
            (_, true) => "O aviso foi retirado.",
            _ => "O aviso continua valendo.",
        }}{(comentario is null ? string.Empty : $"\n\nO que a administração escreveu:\n\n{comentario}")}

        Para ver a decisão, abra o link abaixo:

        {link}

        {Assinatura}
        """);

    // "ate": dia e hora do fim da suspensão; null = banimento.
    public static EmailMessage ContaBloqueada(string nome, string email, string? ate, string motivo) => new(
        email,
        ate is null ? "Sua conta no RPGuild foi banida" : "Sua conta no RPGuild foi suspensa",
        $"""
        Olá, {nome}!

        {(ate is null
            ? "A administração do RPGuild baniu a sua conta. Você não consegue mais entrar no site, e as campanhas em que você é mestre foram canceladas."
            : $"A administração do RPGuild suspendeu a sua conta até {ate} (horário de Brasília). Até lá você não consegue entrar no site. Depois disso o acesso volta sozinho, com tudo como estava.")}

        O que a administração escreveu:

        {motivo}

        Se você acha que foi um engano, responda este e-mail explicando.

        {Assinatura}
        """);

    public static EmailMessage ContaLiberada(string nome, string email, string link) => new(
        email,
        "Você já pode entrar no RPGuild de novo",
        $"""
        Olá, {nome}!

        A administração do RPGuild liberou a sua conta. Você já pode entrar de novo:

        {link}

        {Assinatura}
        """);

    // Para os jogadores. Não diz por que o mestre foi banido.
    public static EmailMessage CampanhaCancelada(
        string nome, string email, string nomeDaCampanha, string nomeDoMestre, string prazo, string link) => new(
        email,
        $"A campanha {nomeDaCampanha} foi cancelada",
        $"""
        Olá, {nome}!

        A conta de {nomeDoMestre}, mestre da campanha {nomeDaCampanha}, foi banida do RPGuild, e a campanha foi cancelada.

        Até {prazo} você pode baixar as suas fichas e os documentos que via, e levar as criações da campanha para a sua oficina. Depois desse dia tudo é apagado.

        {link}

        {Assinatura}
        """);

    public static EmailMessage CampanhaRestaurada(
        string nome, string email, string nomeDaCampanha, string nomeDoMestre, string link) => new(
        email,
        $"A campanha {nomeDaCampanha} voltou",
        $"""
        Olá, {nome}!

        O banimento de {nomeDoMestre} foi desfeito, e a campanha {nomeDaCampanha} voltou como estava. Você já pode abri-la:

        {link}

        {Assinatura}
        """);

    private static string MotivoEmTexto(string motivo) => motivo switch
    {
        MotivosDaDenuncia.Copia => "cópia de livro ou do trabalho de outra pessoa",
        MotivosDaDenuncia.Ofensivo => "conteúdo ofensivo",
        MotivosDaDenuncia.Spam => "spam ou propaganda",
        _ => "outro, explicado abaixo",
    };

    private static string RespostaEmTexto(string resposta) => resposta switch
    {
        TextoDaResposta.Vou => "vou",
        TextoDaResposta.NaoVou => "não vou",
        TextoDaResposta.Talvez => "talvez",
        _ => resposta,
    };

    private static string Duracao(TimeSpan duracao)
    {
        var horas = (int)duracao.TotalHours;
        return horas == 1 ? "1 hora" : $"{horas} horas";
    }
}
