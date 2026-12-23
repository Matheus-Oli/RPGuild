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
        // Só a última avisa: numa rajada, sai um aviso só, com o texto mais novo.
        var mensagem = await conversas.UltimaDeTextoAsync(conversaId, cancellationToken);
        if (mensagem is null || mensagem.Id != mensagemId)
        {
            return;
        }

        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        var faltaLer = membros
            .Where(m => m.UserId != mensagem.AutorId
                && m.EntrouEm <= mensagem.CreatedAt
                && (m.LidaAte is null || m.LidaAte < mensagem.CreatedAt))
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
        var jaAvisados = (await notificacoes.NaoLidasDaConversaAsync(faltaLer, conversaId, cancellationToken))
            .Select(n => n.UserId)
            .ToHashSet();
        foreach (var userId in faltaLer.Where(id => !jaAvisados.Contains(id)))
        {
            await notificador.NotificarAsync(
                userId, new MensagemRecebida(conversaId, nome, autor.Id, autor.Nome, autor.Nick), cancellationToken);
        }

        var aparelhos = await assinaturas.ListarAsync(faltaLer, cancellationToken);
        if (aparelhos.Count > 0)
        {
            var titulo = nome is null ? autor.Nome : $"{autor.Nome} em {nome}";
            var aviso = new AvisoNoAparelho(titulo, TextoDoAviso(mensagem), $"/mensagens/{conversaId}", conversaId);
            var mortas = await push.EnviarAsync(aparelhos, aviso, cancellationToken);
            await assinaturas.ApagarAsync(mortas, cancellationToken);
        }
    }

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

    private static string TextoDoAviso(MensagemDaConversa mensagem) =>
        mensagem.Texto.Length == 0 && mensagem.Foto is not null ? "Mandou uma foto" : Trecho(mensagem.Texto);

    // Corta sem partir um emoji ao meio.
    private static string Trecho(string texto)
    {
        if (texto.Length <= TrechoTamanhoMaximo)
        {
            return texto;
        }

        var fim = char.IsHighSurrogate(texto[TrechoTamanhoMaximo - 1]) ? TrechoTamanhoMaximo - 1 : TrechoTamanhoMaximo;
        return $"{texto[..fim].TrimEnd()}…";
    }
}
