using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

/// <summary>
/// O que se faz com uma mensagem que já está na conversa: editar, apagar, reagir, votar, fixar e buscar.
/// </summary>
public sealed class MensagensService(
    IConversaRepository conversas,
    AcessoAConversa acesso,
    AcessoACampanha campanhas,
    MensagensDaConversa mensagens,
    EventosDasConversas eventos,
    FotosDasConversas fotos,
    TimeProvider relogio)
{
    /// <summary>Quantas mensagens ficam fixadas numa conversa.</summary>
    public const int MaximoDeFixadas = 20;

    /// <summary>
    /// Só o autor edita, sem prazo. Quem já tinha a mensagem vê a marca "editada", e ninguém é avisado.
    /// </summary>
    public async Task<Resultado<MensagemResponse>> EditarAsync(
        Guid userId, Guid conversaId, Guid mensagemId, EditarMensagemRequest request, CancellationToken cancellationToken)
    {
        var alvo = await BuscarParaMexerAsync(userId, conversaId, mensagemId, cancellationToken);
        if (!alvo.Sucesso)
        {
            return alvo.Erro!;
        }

        var (aberta, lista) = alvo.Valor!;
        var mensagem = lista.Mensagem;
        if (mensagem.AutorId != userId)
        {
            return ErrosDeConversas.MensagemNaoEncontrada;
        }

        var texto = RegrasDaConversa.Limpar(request.Texto);
        if (texto.Length == 0 && mensagem.Foto is null && mensagem.Cartao is null && mensagem.DatasDaEnquete is null)
        {
            return ErrosDeConversas.MensagemVazia;
        }

        var mencionados = await conversas.MencionadosAsync(conversaId, Mencoes.Nicks(texto), cancellationToken);
        if (!mensagem.Editar(texto, mencionados, relogio.GetUtcNow()))
        {
            return (await mensagens.ParaAsync(aberta.Eu, [lista], cancellationToken))[0];
        }

        await conversas.SalvarAsync(cancellationToken);
        return await mensagens.EmpurrarAsync(aberta, lista, nova: false, cancellationToken);
    }

    /// <summary>
    /// Só o autor apaga, e para todo mundo, com as reações. Apagar de novo não muda nada.
    /// </summary>
    public async Task<Resultado<Vazio>> ApagarAsync(Guid userId, Guid conversaId, Guid mensagemId, CancellationToken cancellationToken)
    {
        var aberta = await acesso.AbrirAsync(userId, conversaId, cancellationToken);
        if (aberta.Valor is not { } conversa)
        {
            return aberta.Erro!;
        }

        var mensagem = await conversas.BuscarMensagemAsync(conversaId, mensagemId, cancellationToken);
        if (mensagem is not { Tipo: TipoDaMensagem.Texto } || mensagem.AutorId != userId)
        {
            return ErrosDeConversas.MensagemNaoEncontrada;
        }

        var foto = mensagem.Foto?.Path;
        if (mensagem.Apagar(relogio.GetUtcNow()))
        {
            await conversas.SalvarAsync(cancellationToken);
            await conversas.ApagarReacoesAsync(mensagemId, cancellationToken);
            await eventos.ApagadaAsync(conversa.Ids, conversaId, mensagemId, cancellationToken);
            await fotos.ApagarSemUsoAsync(foto is null ? [] : [foto]);
        }

        return Vazio.Valor;
    }

    /// <summary>
    /// Põe, troca ou tira (emoji null) a reação da pessoa.
    /// </summary>
    public async Task<Resultado<MensagemResponse>> ReagirAsync(
        Guid userId, Guid conversaId, Guid mensagemId, ReagirRequest request, CancellationToken cancellationToken)
    {
        var alvo = await BuscarParaMexerAsync(userId, conversaId, mensagemId, cancellationToken);
        if (!alvo.Sucesso)
        {
            return alvo.Erro!;
        }

        var (aberta, lista) = alvo.Valor!;
        var atual = await conversas.BuscarReacaoAsync(mensagemId, userId, cancellationToken);
        var agora = relogio.GetUtcNow();
        var mudou = true;
        switch (atual, request.Emoji)
        {
            case (null, null):
                mudou = false;
                break;
            case (null, { } emoji):
                conversas.Adicionar(ReacaoDaMensagem.Reagir(mensagemId, userId, emoji, agora));
                break;
            case ({ } minha, null):
                conversas.Remover(minha);
                break;
            case ({ } minha, { } emoji):
                mudou = minha.Trocar(emoji, agora);
                break;
        }

        // False: dois toques seguidos, e o primeiro já gravou.
        if (!mudou || !await conversas.SalvarAsync(cancellationToken))
        {
            return (await mensagens.ParaAsync(aberta.Eu, [lista], cancellationToken))[0];
        }

        return await mensagens.EmpurrarAsync(aberta, lista, nova: false, cancellationToken);
    }

    /// <summary>
    /// Diz se a pessoa pode numa das datas da votação, ou tira a resposta (null).
    /// </summary>
    public async Task<Resultado<MensagemResponse>> VotarAsync(
        Guid userId, Guid conversaId, Guid mensagemId, VotarRequest request, CancellationToken cancellationToken)
    {
        var alvo = await BuscarParaMexerAsync(userId, conversaId, mensagemId, cancellationToken);
        if (!alvo.Sucesso)
        {
            return alvo.Erro!;
        }

        var (aberta, lista) = alvo.Valor!;
        if (lista.Mensagem.DatasDaEnquete is not { } datas || request.Opcao < 0 || request.Opcao >= datas.Count)
        {
            return ErrosDeConversas.MensagemNaoEncontrada;
        }

        if (lista.Mensagem.EnqueteEncerradaEm is not null)
        {
            return ErrosDeConversas.EnqueteEncerrada;
        }

        var atual = await conversas.BuscarVotoAsync(mensagemId, userId, request.Opcao, cancellationToken);
        var mudou = true;
        switch (atual, request.Resposta)
        {
            case (null, null):
                mudou = false;
                break;
            case (null, { } resposta):
                conversas.Adicionar(VotoNaEnquete.Votar(mensagemId, userId, request.Opcao, resposta, relogio.GetUtcNow()));
                break;
            case ({ } meu, null):
                conversas.Remover(meu);
                break;
            case ({ } meu, { } resposta):
                mudou = meu.Trocar(resposta);
                break;
        }

        // False: dois toques seguidos, e o primeiro já gravou.
        if (!mudou || !await conversas.SalvarAsync(cancellationToken))
        {
            return (await mensagens.ParaAsync(aberta.Eu, [lista], cancellationToken))[0];
        }

        return await mensagens.EmpurrarAsync(aberta, lista, nova: false, cancellationToken);
    }

    /// <summary>
    /// Quem abriu a votação ou o mestre encerra e reabre.
    /// </summary>
    public async Task<Resultado<MensagemResponse>> EncerrarEnqueteAsync(
        Guid userId, Guid conversaId, Guid mensagemId, EncerrarEnqueteRequest request, CancellationToken cancellationToken)
    {
        var alvo = await BuscarParaMexerAsync(userId, conversaId, mensagemId, cancellationToken);
        if (!alvo.Sucesso)
        {
            return alvo.Erro!;
        }

        var (aberta, lista) = alvo.Valor!;
        if (lista.Mensagem.DatasDaEnquete is null || aberta.Conversa.CampanhaId is not { } campanhaId)
        {
            return ErrosDeConversas.MensagemNaoEncontrada;
        }

        if (lista.Mensagem.AutorId != userId && !(await campanhas.DeMestreAsync(userId, campanhaId, cancellationToken)).Sucesso)
        {
            return ErrosDeConversas.SoQuemAbriuAEnquete;
        }

        if (!lista.Mensagem.EncerrarEnquete(request.Encerrada, relogio.GetUtcNow()))
        {
            return (await mensagens.ParaAsync(aberta.Eu, [lista], cancellationToken))[0];
        }

        await conversas.SalvarAsync(cancellationToken);
        return await mensagens.EmpurrarAsync(aberta, lista, nova: false, cancellationToken);
    }

    /// <summary>
    /// Quem pode escrever na conversa pode fixar e tirar qualquer mensagem dela.
    /// </summary>
    public async Task<Resultado<MensagemResponse>> FixarAsync(
        Guid userId, Guid conversaId, Guid mensagemId, FixarRequest request, CancellationToken cancellationToken)
    {
        var alvo = await BuscarParaMexerAsync(userId, conversaId, mensagemId, cancellationToken);
        if (!alvo.Sucesso)
        {
            return alvo.Erro!;
        }

        var (aberta, lista) = alvo.Valor!;
        if (request.Fixada
            && lista.Mensagem.FixadaEm is null
            && await conversas.ContarFixadasAsync(conversaId, cancellationToken) >= MaximoDeFixadas)
        {
            return ErrosDeConversas.MuitasFixadas;
        }

        if (!lista.Mensagem.Fixar(request.Fixada, relogio.GetUtcNow()))
        {
            return (await mensagens.ParaAsync(aberta.Eu, [lista], cancellationToken))[0];
        }

        await conversas.SalvarAsync(cancellationToken);
        return await mensagens.EmpurrarAsync(aberta, lista, nova: false, cancellationToken);
    }

    /// <summary>
    /// As fixadas que a pessoa pode ver, a fixada por último primeiro.
    /// </summary>
    public async Task<Resultado<MensagemResponse[]>> FixadasAsync(
        Guid userId, Guid conversaId, CancellationToken cancellationToken)
    {
        var aberta = await acesso.AbrirAsync(userId, conversaId, cancellationToken);
        return aberta.Valor is { Eu: var eu }
            ? (await mensagens.ParaAsync(eu, await conversas.FixadasAsync(conversaId, eu.EntrouEm, cancellationToken), cancellationToken)).ToArray()
            : aberta.Erro!;
    }

    /// <summary>
    /// As mensagens com o texto procurado, sem diferenciar maiúsculas nem acentos, as mais novas primeiro.
    /// </summary>
    public async Task<Resultado<PaginaDeMensagensResponse>> BuscarAsync(
        Guid userId, Guid conversaId, BuscarMensagensRequest request, CancellationToken cancellationToken)
    {
        var aberta = await acesso.AbrirAsync(userId, conversaId, cancellationToken);
        if (aberta.Valor is not { Eu: var eu })
        {
            return aberta.Erro!;
        }

        var apos = string.IsNullOrEmpty(request.Cursor) ? null : CursorDeNotificacoes.Decodificar(request.Cursor);
        var padrao = BuscaSemAcento.Padrao(RegrasDaConversa.Limpar(request.Texto));
        var encontradas = await conversas.ProcurarAsync(
            conversaId, eu.EntrouEm, padrao, apos, ListarMensagensRequest.LimitePadrao + 1, cancellationToken);
        return await PaginaAsync(eu, encontradas, ListarMensagensRequest.LimitePadrao, cancellationToken);
    }

    /// <summary>
    /// As mais novas primeiro, paginadas por cursor, desde a entrada da pessoa.
    /// </summary>
    public async Task<Resultado<PaginaDeMensagensResponse>> ListarAsync(
        Guid userId, Guid conversaId, ListarMensagensRequest request, CancellationToken cancellationToken)
    {
        var aberta = await acesso.AbrirAsync(userId, conversaId, cancellationToken);
        if (aberta.Valor is not { Eu: var eu })
        {
            return aberta.Erro!;
        }

        var limite = request.LimiteEfetivo;
        var apos = string.IsNullOrEmpty(request.Cursor) ? null : CursorDeNotificacoes.Decodificar(request.Cursor);
        if (request.Ate is { } mensagemId)
        {
            var alvo = await conversas.BuscarMensagemAsync(conversaId, mensagemId, cancellationToken);
            if (alvo is null || alvo.CreatedAt < eu.EntrouEm)
            {
                return ErrosDeConversas.MensagemNaoEncontrada;
            }

            // Uma página que chega até ela, com algumas a mais para dar contexto.
            var faltam = await conversas.ContarAsync(conversaId, alvo.CreatedAt, apos, cancellationToken);
            limite = Math.Min(faltam + ListarMensagensRequest.LimitePadrao, ListarMensagensRequest.LimiteAteUma);
        }

        // Uma a mais para saber se há próxima página.
        var encontradas = await conversas.MensagensAsync(conversaId, eu.EntrouEm, apos, limite + 1, cancellationToken);
        return await PaginaAsync(eu, encontradas, limite, cancellationToken);
    }

    private async Task<PaginaDeMensagensResponse> PaginaAsync(
        ParticipanteDaConversa eu, IReadOnlyList<MensagemDaLista> encontradas, int limite, CancellationToken cancellationToken)
    {
        var pagina = encontradas.Take(limite).ToList();
        var proximo = encontradas.Count > limite
            ? new CursorDeNotificacoes(pagina[^1].Mensagem.CreatedAt, pagina[^1].Mensagem.Id).Codificar()
            : null;
        return new PaginaDeMensagensResponse(await mensagens.ParaAsync(eu, pagina, cancellationToken), proximo);
    }

    // Uma mensagem de alguém, não apagada, que a pessoa vê, numa conversa em que ela pode escrever.
    private async Task<Resultado<Alvo>> BuscarParaMexerAsync(
        Guid userId, Guid conversaId, Guid mensagemId, CancellationToken cancellationToken)
    {
        var aberta = await acesso.AbrirParaEscreverAsync(userId, conversaId, cancellationToken);
        if (aberta.Valor is not { } conversa)
        {
            return aberta.Erro!;
        }

        return await conversas.BuscarComAutorAsync(conversaId, mensagemId, cancellationToken) is { } lista
            && lista.Mensagem is { Tipo: TipoDaMensagem.Texto, ApagadaEm: null }
            && lista.Mensagem.CreatedAt >= conversa.Eu.EntrouEm
                ? new Alvo(conversa, lista)
                : ErrosDeConversas.MensagemNaoEncontrada;
    }

    private sealed record Alvo(ConversaAberta Aberta, MensagemDaLista Mensagem);
}
