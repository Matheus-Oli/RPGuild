using RPGuild.Application.Contas;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

/// <summary>
/// Fila dos avisos de mensagem nova: quem envia a mensagem não espera por eles.
/// </summary>
public interface IFilaDeAvisosDeMensagem
{
    void Enfileirar(Guid conversaId, Guid mensagemId);
}

/// <summary>
/// Avisa da mensagem nova quem ainda não a leu: um aviso por conversa no sininho e outro nos aparelhos em que a pessoa
/// ligou. Roda alguns segundos depois do envio (<see cref="Espera"/>), então quem está com a conversa aberta não é avisado.
/// </summary>
public sealed class AvisosDeMensagem(
    IConversaRepository conversas,
    INotificacaoRepository notificacoes,
    INotificador notificador,
    EventosDoSininho sininho,
    IAssinaturaDePushRepository assinaturas,
    IEnvioDePush push,
    IIdentityService identity,
    TimeProvider relogio)
{
    public static readonly TimeSpan Espera = TimeSpan.FromSeconds(3);

    /// <summary>Quanto do texto aparece no aviso do aparelho.</summary>
    public const int TrechoTamanhoMaximo = 140;

    public async Task AvisarAsync(Guid conversaId, Guid mensagemId, CancellationToken cancellationToken)
    {
        if (await conversas.BuscarMensagemAsync(conversaId, mensagemId, cancellationToken) is not { ApagadaEm: null } mensagem)
        {
            return;
        }

        // Numa rajada, só a última avisa: sai um aviso só, com o texto mais novo. A menção avisa sempre, até na conversa
        // silenciada.
        var ehAUltima = (await conversas.UltimaDeTextoAsync(conversaId, cancellationToken))?.Id == mensagemId;
        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        var faltaLer = membros
            .Where(m => m.UserId != mensagem.AutorId
                && m.EntrouEm <= mensagem.CreatedAt
                && (m.LidaAte is null || m.LidaAte < mensagem.CreatedAt)
                && (mensagem.Mencionados.Contains(m.UserId) || (ehAUltima && !m.Silenciada)))
            .Select(m => m.UserId)
            .ToList();
        if (faltaLer.Count == 0
            // Com o chat da campanha desligado, a conversa não vem.
            || await conversas.ListarAsync(faltaLer[0], conversaId, cancellationToken) is not [var conversa]
            || await identity.BuscarPerfilAsync(mensagem.AutorId, cancellationToken) is not { } autor)
        {
            return;
        }

        // Null só na conversa de dois.
        var nome = conversa.NomeDaCampanha ?? conversa.Conversa.Nome;
        // Cada um vê quem escreveu pelo apelido que deu.
        var apelidos = await conversas.ApelidosDadosAAsync(autor.Id, faltaLer, cancellationToken);
        var jaAvisados = await notificacoes.NaoLidasDaConversaAsync(faltaLer, conversaId, cancellationToken);
        foreach (var userId in faltaLer)
        {
            var quem = apelidos.GetValueOrDefault(userId, autor.Nome);
            Aviso aviso = mensagem.Mencionados.Contains(userId)
                ? new MencaoNaConversa(conversaId, nome, autor.Id, quem, autor.Nick)
                : new MensagemRecebida(conversaId, nome, autor.Id, quem, autor.Nick);
            // Quem já tem o aviso de menção não precisa do outro.
            if (!jaAvisados.Any(n => n.UserId == userId && (n.Tipo == aviso.Tipo || n.Tipo == TiposDeNotificacao.MencaoNaConversa)))
            {
                await notificador.NotificarAsync(userId, aviso, cancellationToken);
            }
        }

        var aparelhos = await assinaturas.ListarAsync(faltaLer, cancellationToken);
        foreach (var grupo in aparelhos.GroupBy(a => Titulo(
            apelidos.GetValueOrDefault(a.UserId, autor.Nome), nome, mensagem.Mencionados.Contains(a.UserId))))
        {
            var aviso = new AvisoNoAparelho(grupo.Key, TextoDoAviso(mensagem), $"/mensagens/{conversaId}", conversaId);
            var mortas = await push.EnviarAsync([.. grupo], aviso, cancellationToken);
            await assinaturas.ApagarAsync(mortas, cancellationToken);
        }
    }

    private static string Titulo(string autor, string? conversa, bool mencao) => (mencao, conversa) switch
    {
        (true, null) => $"{autor} mencionou você",
        (true, _) => $"{autor} mencionou você em {conversa}",
        (false, null) => autor,
        _ => $"{autor} em {conversa}",
    };

    /// <summary>
    /// A pessoa leu a conversa ou saiu dela: o aviso some do sininho.
    /// </summary>
    public async Task LimparAsync(IReadOnlyCollection<Guid> userIds, Guid conversaId, CancellationToken cancellationToken)
    {
        var avisos = await notificacoes.NaoLidasDaConversaAsync(userIds, conversaId, cancellationToken);
        if (avisos.Count == 0)
        {
            return;
        }

        foreach (var aviso in avisos)
        {
            _ = aviso.MarcarComoLida(relogio.GetUtcNow());
        }

        await notificacoes.SalvarAlteracoesAsync(cancellationToken);
        foreach (var aviso in avisos)
        {
            await sininho.LidaAsync(aviso.UserId, aviso.Id, cancellationToken);
        }
    }

    private static string TextoDoAviso(MensagemDaConversa mensagem) => (mensagem.Texto, mensagem.Foto, mensagem.Cartao) switch
    {
        ({ Length: > 0 } texto, _, _) => TrechoDoTexto.Cortar(texto, TrechoTamanhoMaximo),
        _ when mensagem.DatasDaEnquete is not null => "Abriu a votação do melhor dia",
        (_, not null, _) => "Mandou uma foto",
        (_, _, { Tipo: TipoDoCartao.Rolagem }) => "Mandou uma rolagem",
        (_, _, { Tipo: TipoDoCartao.Ficha } ficha) => $"Mandou a ficha {ficha.Nome}",
        (_, _, { } documento) => $"Mandou o documento {documento.Nome}",
        _ => string.Empty,
    };
}
