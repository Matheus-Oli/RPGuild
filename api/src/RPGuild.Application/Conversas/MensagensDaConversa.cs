using RPGuild.Application.Taberna;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

/// <summary>
/// As mensagens como cada pessoa as vê: com as reações, o trecho citado e o cartão. O trecho citado só vai para quem já
/// estava na conversa quando a mensagem citada foi escrita, e o cartão diz se aquela pessoa pode abrir o conteúdo.
/// </summary>
public sealed class MensagensDaConversa(
    IConversaRepository conversas, ICartoesRepository cartoes, IStorageService storage, EventosDasConversas eventos)
{
    /// <summary>Quanto do texto vai no trecho citado.</summary>
    public const int TrechoTamanhoMaximo = 200;

    public async Task<IReadOnlyList<MensagemResponse>> ParaAsync(
        ParticipanteDaConversa quemVe, IReadOnlyList<MensagemDaLista> mensagens, CancellationToken cancellationToken)
    {
        var partes = await CarregarAsync(mensagens, cancellationToken);
        return [.. mensagens.Select(m => Resposta(m, quemVe, partes))];
    }

    /// <summary>
    /// Empurra a mensagem nova (ou a que mudou) a cada participante, do jeito que ele a vê. Quem entrou no grupo depois dela
    /// não recebe nada. Devolve a versão de quem fez o pedido.
    /// </summary>
    public async Task<MensagemResponse> EmpurrarAsync(
        ConversaAberta aberta, MensagemDaLista mensagem, bool nova, CancellationToken cancellationToken)
    {
        var partes = await CarregarAsync([mensagem], cancellationToken);
        foreach (var membro in aberta.Membros.Where(m => m.EntrouEm <= mensagem.Mensagem.CreatedAt))
        {
            var resposta = Resposta(mensagem, membro, partes);
            await (nova
                ? eventos.MensagemAsync(membro.UserId, aberta.Conversa.Id, resposta, cancellationToken)
                : eventos.MensagemMudouAsync(membro.UserId, aberta.Conversa.Id, resposta, cancellationToken));
        }

        return Resposta(mensagem, aberta.Eu, partes);
    }

    /// <summary>
    /// Só o que a lista de conversas mostra da última mensagem: sem reações, sem o trecho citado e sem abrir o cartão.
    /// </summary>
    public MensagemResponse Resumo(MensagemDaLista mensagem, ParticipanteDaConversa quemVe) => Resposta(mensagem, quemVe, Partes.Nenhuma);

    public UsuarioDaTaberna Usuario(PessoaDaLista pessoa) =>
        new(pessoa.Id, pessoa.Nome, pessoa.Nick, pessoa.AvatarPath is null ? null : storage.ObterUrlPublica(pessoa.AvatarPath));

    private async Task<Partes> CarregarAsync(IReadOnlyList<MensagemDaLista> mensagens, CancellationToken cancellationToken)
    {
        if (mensagens.Count == 0)
        {
            return Partes.Nenhuma;
        }

        var reacoes = await conversas.ReacoesAsync([.. mensagens.Select(m => m.Mensagem.Id)], cancellationToken);
        Guid[] citadas = [.. mensagens.Select(m => m.Mensagem.RespostaAId).OfType<Guid>().Distinct()];
        CartaoDaMensagem[] comAcesso =
            [.. mensagens.Select(m => m.Mensagem.Cartao).OfType<CartaoDaMensagem>().Where(c => c.Tipo != TipoDoCartao.Rolagem)];
        Guid[] enquetes = [.. mensagens.Where(m => m.Mensagem.DatasDaEnquete is not null).Select(m => m.Mensagem.Id)];
        return new Partes(
            reacoes.ToLookup(r => r.MensagemId),
            citadas.Length == 0 ? [] : (await conversas.MensagensPorIdAsync(citadas, cancellationToken)).ToDictionary(m => m.Mensagem.Id),
            comAcesso.Length == 0 ? new Dictionary<Guid, AcessoDoCartao>() : await cartoes.AcessosAsync(comAcesso, cancellationToken),
            (enquetes.Length == 0 ? [] : await conversas.VotosAsync(enquetes, cancellationToken)).ToLookup(v => v.MensagemId));
    }

    private MensagemResponse Resposta(MensagemDaLista lista, ParticipanteDaConversa quemVe, Partes partes)
    {
        var (m, autor, dados) = lista;
        return new MensagemResponse(
            m.Id,
            Usuario(autor),
            m.Tipo,
            m.Texto,
            m.ApagadaEm is not null,
            m.CreatedAt,
            m.Foto is { } foto ? new(storage.ObterUrlPublica(foto.Path), foto.Largura, foto.Altura) : null,
            m.Cartao is { } cartao ? Cartao(cartao, quemVe.UserId, dados, partes) : null,
            m.RespostaAId is { } citada && partes.Citadas.TryGetValue(citada, out var original) && original.Mensagem.CreatedAt >= quemVe.EntrouEm
                ? Citacao(original)
                : null,
            m.Mencionados,
            [.. partes.Reacoes[m.Id].Select(r => new ReacaoResponse(r.Pessoa.Id, r.Pessoa.Nome, r.Emoji))],
            m.EditadaEm,
            m.FixadaEm,
            m.DatasDaEnquete is { } datas
                ? new EnqueteResponse(
                    [.. datas.Select((inicio, opcao) => new DataDaEnqueteResponse(
                        inicio, [.. partes.Votos[m.Id].Where(v => v.Opcao == opcao).Select(v => new VotoResponse(v.UserId, v.Nome, v.Resposta))]))],
                    m.EnqueteEncerradaEm)
                : null);
    }

    private CitacaoResponse Citacao(MensagemDaLista original) => new(
        original.Mensagem.Id,
        Usuario(original.Autor),
        TrechoDoTexto.Cortar(original.Mensagem.Texto, TrechoTamanhoMaximo),
        original.Mensagem.Foto is not null,
        original.Mensagem.DatasDaEnquete is null ? original.Mensagem.Cartao?.Tipo : TipoDoCartao.Enquete,
        original.Mensagem.ApagadaEm is not null);

    private static CartaoResponse Cartao(CartaoDaMensagem cartao, Guid quemVe, DadoEBandeja? dados, Partes partes) => new(
        cartao.Tipo,
        cartao.ReferenciaId,
        cartao.CampanhaId,
        cartao.Nome,
        cartao.Tipo != TipoDoCartao.Rolagem && partes.Acessos.TryGetValue(cartao.ReferenciaId, out var acesso) && acesso.PodeAbrir(quemVe),
        cartao.Rolagem is null ? null : RolagemEmJson.Ler(cartao.Rolagem, dados));

    private sealed record Partes(
        ILookup<Guid, ReacaoDaLista> Reacoes,
        IReadOnlyDictionary<Guid, MensagemDaLista> Citadas,
        IReadOnlyDictionary<Guid, AcessoDoCartao> Acessos,
        ILookup<Guid, VotoDaLista> Votos)
    {
        public static readonly Partes Nenhuma = new(
            Array.Empty<ReacaoDaLista>().ToLookup(r => r.MensagemId),
            new Dictionary<Guid, MensagemDaLista>(),
            new Dictionary<Guid, AcessoDoCartao>(),
            Array.Empty<VotoDaLista>().ToLookup(v => v.MensagemId));
    }
}

public static class TrechoDoTexto
{
    /// <summary>
    /// Corta sem partir um emoji ao meio.
    /// </summary>
    public static string Cortar(string texto, int maximo)
    {
        if (texto.Length <= maximo)
        {
            return texto;
        }

        var fim = char.IsHighSurrogate(texto[maximo - 1]) ? maximo - 1 : maximo;
        return $"{texto[..fim].TrimEnd()}…";
    }
}
