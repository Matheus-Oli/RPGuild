using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.Musicas;

namespace RPGuild.Application.Musicas;

/// <summary>
/// As músicas da campanha e o tocador compartilhado. Só o mestre envia, renomeia, apaga e controla; todos os membros
/// ouvem. O volume e o mudo são de cada navegador e não passam por aqui. Cada mudança empurra o MusicChanged.
/// </summary>
public sealed class MusicaService(
    IMusicaRepository musicas,
    IArquivosDeMusica arquivos,
    IPresencaNaCampanha presenca,
    AcessoACampanha acessos,
    EventosDasMusicas eventos,
    ITransacao transacao,
    TimeProvider relogio)
{
    public async Task<Resultado<MusicasDaCampanhaResponse>> ObterAsync(
        Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        await PausarSeVaziaAsync(campanhaId, cancellationToken);

        var mestre = acesso.Valor!.OwnerId == userId;
        var lista = await musicas.ListarAsync(campanhaId, cancellationToken);
        var tocador = await musicas.TocadorAsync(campanhaId, cancellationToken);
        return new MusicasDaCampanhaResponse(
            mestre,
            mestre ? [.. lista.Select(Resposta)] : [],
            Resposta(tocador, lista),
            mestre ? lista.Sum(m => m.TamanhoBytes) : 0,
            RegrasDasMusicas.MaximoPorCampanha,
            RegrasDasMusicas.MaximoPorArquivo,
            relogio.GetUtcNow());
    }

    /// <summary>
    /// Recebe o arquivo em fluxo (nada fica inteiro na memória). O acesso e o espaço são conferidos antes de ler o corpo;
    /// o limite da campanha, de novo no fim, com a trava.
    /// </summary>
    public async Task<Resultado<MusicaResponse>> EnviarAsync(
        Guid userId, Guid campanhaId, string? nome, int duracaoMs, long? tamanho, Stream corpo, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        nome = nome?.Trim();
        if (string.IsNullOrEmpty(nome) || nome.Length > MusicaDaCampanha.NomeTamanhoMaximo)
        {
            return ErrosDasMusicas.NomeInvalido;
        }

        if (duracaoMs is < RegrasDasMusicas.DuracaoMinimaMs or > RegrasDasMusicas.DuracaoMaximaMs)
        {
            return ErrosDasMusicas.DuracaoInvalida;
        }

        if (tamanho > RegrasDasMusicas.MaximoPorArquivo)
        {
            return ErrosDasMusicas.ArquivoGrande;
        }

        var usado = (await musicas.ListarAsync(campanhaId, cancellationToken)).Sum(m => m.TamanhoBytes);
        if (usado + (tamanho ?? 0) > RegrasDasMusicas.MaximoPorCampanha)
        {
            return ErrosDasMusicas.SemEspacoNaCampanha;
        }

        if (!arquivos.TemEspaco())
        {
            return ErrosDasMusicas.SemEspacoNoServidor;
        }

        var comeco = new byte[FormatosDeMusica.BytesParaReconhecer];
        var lidos = await corpo.ReadAtLeastAsync(comeco, comeco.Length, throwOnEndOfStream: false, cancellationToken);
        if (FormatosDeMusica.Reconhecer(comeco.AsSpan(0, lidos)) is not { } extensao)
        {
            return ErrosDasMusicas.FormatoInvalido;
        }

        var arquivo = FormatosDeMusica.NovoArquivo(extensao);
        if (await arquivos.GuardarAsync(arquivo, comeco.AsMemory(0, lidos), corpo, RegrasDasMusicas.MaximoPorArquivo, cancellationToken)
            is not { } bytes)
        {
            return ErrosDasMusicas.ArquivoGrande;
        }

        MusicaDaCampanha? musica = null;
        TocadorResponse? estado = null;
        try
        {
            await transacao.ExecutarAsync(
                async () =>
                {
                    var agora = relogio.GetUtcNow();
                    var tocador = await musicas.TocadorParaAlterarAsync(campanhaId, agora, cancellationToken);
                    var lista = await musicas.ListarAsync(campanhaId, cancellationToken);
                    if (lista.Sum(m => m.TamanhoBytes) + bytes > RegrasDasMusicas.MaximoPorCampanha)
                    {
                        return;
                    }

                    var nova = MusicaDaCampanha.Criar(campanhaId, nome, arquivo, bytes, duracaoMs, agora);
                    await musicas.AdicionarAsync(nova, cancellationToken);
                    await musicas.SalvarAlteracoesAsync(cancellationToken);
                    estado = Resposta(tocador, lista);
                    musica = nova;
                },
                cancellationToken);
        }
        catch
        {
            arquivos.Apagar(arquivo);
            throw;
        }

        if (musica is null)
        {
            arquivos.Apagar(arquivo);
            return ErrosDasMusicas.SemEspacoNaCampanha;
        }

        await eventos.MudouAsync(campanhaId, estado!, listaMudou: true, cancellationToken);
        return Resposta(musica);
    }

    /// <summary>
    /// Guarda um vídeo do YouTube na lista. Só o id: cada navegador toca pelo player do YouTube.
    /// </summary>
    public async Task<Resultado<MusicaResponse>> AdicionarDoYoutubeAsync(
        Guid userId, Guid campanhaId, AdicionarDoYoutubeRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        MusicaDaCampanha? musica = null;
        TocadorResponse? estado = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var agora = relogio.GetUtcNow();
                var tocador = await musicas.TocadorParaAlterarAsync(campanhaId, agora, cancellationToken);
                var lista = await musicas.ListarAsync(campanhaId, cancellationToken);
                if (lista.Count(m => m.YoutubeId is not null) >= RegrasDasMusicas.MaximoDeVideos)
                {
                    return;
                }

                var nova = MusicaDaCampanha.DoYoutube(campanhaId, request.Nome!.Trim(), request.VideoId!, request.DuracaoMs, agora);
                await musicas.AdicionarAsync(nova, cancellationToken);
                await musicas.SalvarAlteracoesAsync(cancellationToken);
                estado = Resposta(tocador, lista);
                musica = nova;
            },
            cancellationToken);
        if (musica is null)
        {
            return ErrosDasMusicas.MuitosVideos;
        }

        await eventos.MudouAsync(campanhaId, estado!, listaMudou: true, cancellationToken);
        return Resposta(musica);
    }

    public async Task<Resultado<MusicaResponse>> RenomearAsync(
        Guid userId, Guid campanhaId, Guid musicaId, RenomearMusicaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var musica = await musicas.BuscarAsync(campanhaId, musicaId, cancellationToken);
        if (musica is null)
        {
            return ErrosDasMusicas.MusicaNaoEncontrada;
        }

        musica.Renomear(request.Nome!.Trim());
        await musicas.SalvarAlteracoesAsync(cancellationToken);

        var estado = Resposta(
            await musicas.TocadorAsync(campanhaId, cancellationToken), await musicas.ListarAsync(campanhaId, cancellationToken));
        await eventos.MudouAsync(campanhaId, estado, listaMudou: true, cancellationToken);
        return Resposta(musica);
    }

    /// <summary>
    /// Apaga a música e o arquivo. Se era a que tocava, a mesa fica em silêncio.
    /// </summary>
    public async Task<Resultado<Vazio>> ApagarAsync(
        Guid userId, Guid campanhaId, Guid musicaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        MusicaDaCampanha? apagada = null;
        TocadorResponse? estado = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var agora = relogio.GetUtcNow();
                var tocador = await musicas.TocadorParaAlterarAsync(campanhaId, agora, cancellationToken);
                var musica = await musicas.BuscarAsync(campanhaId, musicaId, cancellationToken);
                if (musica is null)
                {
                    return;
                }

                if (tocador.PorCima.Any(s => s.MusicaId == musicaId))
                {
                    tocador.MudarPorCima([.. tocador.PorCima.Where(s => s.MusicaId != musicaId)]);
                }

                if (tocador.MusicaId == musicaId)
                {
                    tocador.Mudar(null, tocando: false, 0, tocador.Repeticao, agora);
                }

                musicas.Remover(musica);
                await musicas.SalvarAlteracoesAsync(cancellationToken);
                apagada = musica;
                estado = Resposta(tocador, await musicas.ListarAsync(campanhaId, cancellationToken));
            },
            cancellationToken);
        if (apagada is null)
        {
            return ErrosDasMusicas.MusicaNaoEncontrada;
        }

        if (apagada.Arquivo is { } arquivo)
        {
            arquivos.Apagar(arquivo);
        }

        await eventos.MudouAsync(campanhaId, estado!, listaMudou: true, cancellationToken);
        return Vazio.Valor;
    }

    public async Task<Resultado<TocadorResponse>> ControlarAsync(
        Guid userId, Guid campanhaId, ControlarTocadorRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        TocadorResponse? estado = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var agora = relogio.GetUtcNow();
                var tocador = await musicas.TocadorParaAlterarAsync(campanhaId, agora, cancellationToken);
                var lista = await musicas.ListarAsync(campanhaId, cancellationToken);
                var musica = lista.FirstOrDefault(m => m.Id == request.MusicaId);
                if (request.MusicaId is not null && musica is null)
                {
                    return;
                }

                var posicao = 0;
                if (musica is not null)
                {
                    posicao = request.PosicaoMs
                        ?? (tocador.MusicaId == musica.Id ? tocador.PosicaoEm(agora, musica.DuracaoMs) : 0);
                    posicao = posicao >= musica.DuracaoMs ? 0 : posicao;
                }

                if (musica is not null && request.Tocando && musica.Id != tocador.MusicaId)
                {
                    tocador.Trocar(lista.FirstOrDefault(m => m.Id == tocador.MusicaId), musica, posicao, request.Repeticao!, agora);
                }
                else
                {
                    tocador.Mudar(musica?.Id, request.Tocando, posicao, request.Repeticao!, agora);
                }

                await musicas.SalvarAlteracoesAsync(cancellationToken);
                estado = Resposta(tocador, lista);
            },
            cancellationToken);
        if (estado is null)
        {
            return ErrosDasMusicas.MusicaNaoEncontrada;
        }

        await eventos.MudouAsync(campanhaId, estado, listaMudou: false, cancellationToken);
        return estado;
    }

    /// <summary>
    /// Toca um som por cima da principal, ou muda o volume e a repetição do que já toca (sem recomeçar).
    /// </summary>
    public Task<Resultado<TocadorResponse>> TocarPorCimaAsync(
        Guid userId, Guid campanhaId, Guid musicaId, TocarPorCimaRequest request, CancellationToken cancellationToken) =>
        MudarPorCimaAsync(
            userId,
            campanhaId,
            (sons, lista, agora) =>
            {
                if (lista.FirstOrDefault(m => m.Id == musicaId) is not { } musica)
                {
                    return ErrosDasMusicas.MusicaNaoEncontrada;
                }

                if (musica.YoutubeId is not null)
                {
                    return ErrosDasMusicas.VideoPorCima;
                }

                var i = sons.FindIndex(s => s.MusicaId == musicaId);
                if (i >= 0)
                {
                    // Deixando de repetir, termina a volta atual em vez de sumir por já ter passado da duração.
                    var volta = (long)Math.Max(0, (agora - sons[i].IniciadoEm).TotalMilliseconds) / musica.DuracaoMs;
                    sons[i] = sons[i] with
                    {
                        Volume = request.Volume,
                        Repete = request.Repete,
                        IniciadoEm = sons[i].IniciadoEm.AddMilliseconds(volta * musica.DuracaoMs),
                    };
                    return null;
                }

                if (sons.Count >= SomPorCima.MaximoPorVez)
                {
                    return ErrosDasMusicas.MuitosSonsPorCima;
                }

                sons.Add(new SomPorCima(musicaId, request.Volume, request.Repete, agora));
                return null;
            },
            cancellationToken);

    public Task<Resultado<TocadorResponse>> PararPorCimaAsync(
        Guid userId, Guid campanhaId, Guid musicaId, CancellationToken cancellationToken) =>
        MudarPorCimaAsync(
            userId,
            campanhaId,
            (sons, _, _) =>
            {
                sons.RemoveAll(s => s.MusicaId == musicaId);
                return null;
            },
            cancellationToken);

    /// <summary>
    /// Silêncio: para a principal e tudo que toca por cima.
    /// </summary>
    public async Task<Resultado<TocadorResponse>> PararTudoAsync(
        Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        TocadorResponse? estado = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var agora = relogio.GetUtcNow();
                var tocador = await musicas.TocadorParaAlterarAsync(campanhaId, agora, cancellationToken);
                tocador.Mudar(null, tocando: false, 0, tocador.Repeticao, agora);
                tocador.MudarPorCima([]);
                await musicas.SalvarAlteracoesAsync(cancellationToken);
                estado = Resposta(tocador, []);
            },
            cancellationToken);

        await eventos.MudouAsync(campanhaId, estado!, listaMudou: false, cancellationToken);
        return estado!;
    }

    private async Task<Resultado<TocadorResponse>> MudarPorCimaAsync(
        Guid userId,
        Guid campanhaId,
        Func<List<SomPorCima>, IReadOnlyList<MusicaDaCampanha>, DateTimeOffset, Erro?> mudar,
        CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        Erro? erro = null;
        TocadorResponse? estado = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var agora = relogio.GetUtcNow();
                var tocador = await musicas.TocadorParaAlterarAsync(campanhaId, agora, cancellationToken);
                var lista = await musicas.ListarAsync(campanhaId, cancellationToken);

                // Os que tocaram uma vez e acabaram saem aqui: ninguém avisa o fim deles.
                var sons = tocador.PorCima
                    .Where(s => lista.FirstOrDefault(m => m.Id == s.MusicaId) is { } m && !s.Acabou(m.DuracaoMs, agora))
                    .ToList();
                erro = mudar(sons, lista, agora);
                if (erro is not null)
                {
                    return;
                }

                tocador.MudarPorCima(sons);
                await musicas.SalvarAlteracoesAsync(cancellationToken);
                estado = Resposta(tocador, lista);
            },
            cancellationToken);
        if (erro is not null)
        {
            return erro;
        }

        await eventos.MudouAsync(campanhaId, estado!, listaMudou: false, cancellationToken);
        return estado!;
    }

    /// <summary>
    /// Como uma música dá lugar à outra. A que toca não para nem muda de ponto.
    /// </summary>
    public async Task<Resultado<TocadorResponse>> MudarTransicaoAsync(
        Guid userId, Guid campanhaId, MudarTransicaoRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        TocadorResponse? estado = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var tocador = await musicas.TocadorParaAlterarAsync(campanhaId, relogio.GetUtcNow(), cancellationToken);
                tocador.MudarTransicao(request.Tipo!, request.DuracaoMs);
                await musicas.SalvarAlteracoesAsync(cancellationToken);
                estado = Resposta(tocador, await musicas.ListarAsync(campanhaId, cancellationToken));
            },
            cancellationToken);

        await eventos.MudouAsync(campanhaId, estado!, listaMudou: false, cancellationToken);
        return estado!;
    }

    /// <summary>
    /// A música acabou (ou está na hora de cruzar com a próxima) e a lista segue. Qualquer membro pode avisar (o mestre pode não estar na tela): vale só o primeiro
    /// aviso de cada versão, e só se a música já devia ter acabado. Devolve sempre o estado atual.
    /// </summary>
    public async Task<Resultado<TocadorResponse>> AvancarAsync(
        Guid userId, Guid campanhaId, AvancarTocadorRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        TocadorResponse? estado = null;
        var avancou = false;
        await transacao.ExecutarAsync(
            async () =>
            {
                var agora = relogio.GetUtcNow();
                var tocador = await musicas.TocadorParaAlterarAsync(campanhaId, agora, cancellationToken);
                var lista = await musicas.ListarAsync(campanhaId, cancellationToken);
                var atual = lista.ToList().FindIndex(m => m.Id == tocador.MusicaId);
                if (atual >= 0
                    && tocador.Tocando
                    && tocador.Versao == request.Versao
                    && tocador.Repeticao == TocadorDaCampanha.RepetirTodas
                    && tocador.PosicaoEm(
                        agora + RegrasDasMusicas.FolgaDoFim + tocador.AntecedenciaDaProxima(lista[atual]), lista[atual].DuracaoMs)
                    >= lista[atual].DuracaoMs)
                {
                    tocador.Trocar(lista[atual], lista[(atual + 1) % lista.Count], 0, tocador.Repeticao, agora);
                    await musicas.SalvarAlteracoesAsync(cancellationToken);
                    avancou = true;
                }

                estado = Resposta(tocador, lista);
            },
            cancellationToken);

        if (avancou)
        {
            await eventos.MudouAsync(campanhaId, estado!, listaMudou: false, cancellationToken);
        }

        return estado!;
    }

    /// <summary>
    /// Pausa a música e tira os sons por cima se a campanha ficou sem ninguém por um tempo. Chamado antes de alguém entrar.
    /// </summary>
    public async Task PausarSeVaziaAsync(Guid campanhaId, CancellationToken cancellationToken)
    {
        if (presenca.VaziaDesde(campanhaId) is not { } desde
            || relogio.GetUtcNow() - desde < RegrasDasMusicas.PausaComMesaVazia
            || await musicas.TocadorAsync(campanhaId, cancellationToken) is not { } visto
            || (!visto.Tocando && visto.PorCima.Count == 0))
        {
            return;
        }

        await transacao.ExecutarAsync(
            async () =>
            {
                var agora = relogio.GetUtcNow();
                var tocador = await musicas.TocadorParaAlterarAsync(campanhaId, agora, cancellationToken);
                var musica = (await musicas.ListarAsync(campanhaId, cancellationToken)).FirstOrDefault(m => m.Id == tocador.MusicaId);
                if (tocador.PorCima.Count > 0)
                {
                    tocador.MudarPorCima([]);
                }

                if (tocador.Tocando && musica is not null)
                {
                    // O ponto em que a última pessoa saiu.
                    tocador.Mudar(musica.Id, tocando: false, tocador.PosicaoEm(desde, musica.DuracaoMs), tocador.Repeticao, agora);
                }

                await musicas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);
    }

    private static MusicaResponse Resposta(MusicaDaCampanha m) =>
        new(m.Id, m.Nome, m.Arquivo is null ? null : $"/api/music/{m.Arquivo}", m.YoutubeId, m.DuracaoMs, m.TamanhoBytes);

    private static TocadorResponse Resposta(TocadorDaCampanha? t, IReadOnlyList<MusicaDaCampanha> lista) =>
        t is null
            ? new(
                null,
                false,
                0,
                DateTimeOffset.UnixEpoch,
                TocadorDaCampanha.RepetirTodas,
                TocadorDaCampanha.TransicaoCruzar,
                TocadorDaCampanha.TransicaoPadraoMs,
                [],
                0)
            : new(
                lista.FirstOrDefault(m => m.Id == t.MusicaId) is { } m ? Resposta(m) : null,
                t.Tocando,
                t.PosicaoMs,
                t.IniciadaEm,
                t.Repeticao,
                t.Transicao,
                t.TransicaoMs,
                [
                    .. from som in t.PorCima
                       join faixa in lista on som.MusicaId equals faixa.Id
                       select new SomPorCimaResponse(Resposta(faixa), som.Volume, som.Repete, som.IniciadoEm),
                ],
                t.Versao);
}
