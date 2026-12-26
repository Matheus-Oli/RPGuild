using Microsoft.Extensions.Logging;
using RPGuild.Application.Comum;
using RPGuild.Application.Conversas;
using RPGuild.Application.Documentos;
using RPGuild.Application.MapasMentais;
using RPGuild.Application.Musicas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Rolagens;
using RPGuild.Application.Sessoes;
using RPGuild.Application.Uploads;
using RPGuild.Application.Voz;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Sessoes;

namespace RPGuild.Application.Campanhas;

public sealed class CampanhaService(
    ICampanhaRepository campanhas,
    ISistemasRepository sistemas,
    GradeDeCampanhas grade,
    AcessoACampanha acessos,
    ConviteService convites,
    ISessoesDaCampanha sessoes,
    IPedidosDeSaidaDaCampanha pedidosDeSaida,
    IDocumentosDaCampanha documentos,
    IMapaDaCampanha mapa,
    IBandejaDaCampanha bandeja,
    IRolagensDaCampanha rolagens,
    ImagensDosDocumentos imagensDosDocumentos,
    AtividadesDaCampanha atividades,
    IStorageService storage,
    IMusicaRepository musicas,
    IArquivosDeMusica arquivosDeMusica,
    ImagensDosMapasMentais imagensDosMapasMentais,
    INotificador notificador,
    EventosDaCampanha eventos,
    ChatDaCampanha chat,
    ChamadaService chamadas,
    ITransacao transacao,
    TimeProvider relogio,
    ILogger<CampanhaService> logger)
{
    /// <summary>
    /// Quem cria é o mestre, e a campanha entra no início da grade dele. Os convidados (amigos do mestre) recebem os
    /// convites na mesma transação: se a posição ou um convite falhar, nada é criado. O request já chega validado.
    /// </summary>
    public async Task<Resultado<CampanhaDetalheResponse>> CriarAsync(
        Guid userId, CriarCampanhaRequest request, CancellationToken cancellationToken)
    {
        var sistema = await sistemas.BuscarPorSlugAsync(request.Sistema, cancellationToken);
        if (sistema is not { Ativo: true })
        {
            return ErrosDeCampanha.SistemaIndisponivel;
        }

        if (!ImagensDoUsuario(userId, request.CapaPath, request.BannerPath))
        {
            return ErrosDeCampanha.ImagemForaDaPasta;
        }

        var convidados = request.Convidados ?? [];
        if (await convites.ValidarAsync(userId, convidados, jogadores: [], comPendente: [], cancellationToken) is { } erro)
        {
            return erro;
        }

        var campanha = Campanha.Criar(
            userId,
            sistema.Id,
            request.Nome.Trim(),
            request.Descricao,
            request.CapaPath,
            request.BannerPath,
            relogio.GetUtcNow(),
            OpcoesDeRegras.PadraoDoSistema(sistema.Slug));
        IReadOnlyList<ConviteDeCampanha> novos = [];
        await transacao.ExecutarAsync(
            async () =>
            {
                await campanhas.AdicionarAsync(campanha, cancellationToken);
                await campanhas.SalvarAlteracoesAsync(cancellationToken);
                await grade.ColocarNoInicioAsync(userId, campanha.Id, cancellationToken);
                novos = await convites.AdicionarAsync(campanha.Id, userId, convidados, cancellationToken);
                await campanhas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        var criada = await RecarregarAsync(campanha.Id, cancellationToken);
        await convites.AvisarConvidadosAsync(novos, criada, cancellationToken);
        return await DetalheAsync(criada, userId, cancellationToken);
    }

    /// <summary>
    /// Só o mestre. O sistema não muda. Capa ou banner trocados ou removidos são apagados do storage. Se algo mudou, os
    /// jogadores recebem o aviso nº 17 e o grupo da campanha, o CampaignUpdated.
    /// </summary>
    public async Task<Resultado<CampanhaDetalheResponse>> EditarAsync(
        Guid userId, Guid campanhaId, EditarCampanhaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (!ImagensDoUsuario(userId, request.CapaPath, request.BannerPath))
        {
            return ErrosDeCampanha.ImagemForaDaPasta;
        }

        var campanha = acesso.Valor!;
        string?[] imagensAntigas = [campanha.CapaPath, campanha.BannerPath];
        var mudou = campanha.Editar(request.Nome.Trim(), request.Descricao, request.CapaPath, request.BannerPath, relogio.GetUtcNow());
        await campanhas.SalvarAlteracoesAsync(cancellationToken);

        await ApagarImagensAsync(imagensAntigas.Where(path => path != campanha.CapaPath && path != campanha.BannerPath), cancellationToken);

        var editada = await RecarregarAsync(campanhaId, cancellationToken);
        if (mudou)
        {
            foreach (var jogador in editada.Jogadores)
            {
                await notificador.NotificarAsync(jogador.Pessoa.Id, new CampanhaEditada(campanha.Id, campanha.Nome), cancellationToken);
            }

            await eventos.CampanhaAtualizadaAsync(
                new CampanhaAtualizadaEvento(
                    campanha.Id,
                    campanha.Nome,
                    campanha.Descricao,
                    new SistemaDaCampanhaResponse(editada.Sistema.Slug, editada.Sistema.Nome),
                    Url(campanha.CapaPath),
                    Url(campanha.BannerPath)),
                cancellationToken);
            // O chat leva o nome da campanha.
            await chat.AvisarMudancaAsync(campanhaId, cancellationToken);
        }

        return await DetalheAsync(editada, userId, cancellationToken);
    }

    /// <summary>
    /// Só o mestre. Grava as regras da mesa (não mexe no updated_at) e, se algo mudou, avisa o grupo da campanha com o
    /// RuleOptionsChanged. O servidor não impõe o 4d6 e o PV rolado (o front é quem esconde); as rolagens escondidas, sim.
    /// </summary>
    public async Task<Resultado<CampanhaDetalheResponse>> MudarOpcoesDeRegrasAsync(
        Guid userId, Guid campanhaId, MudarOpcoesDeRegrasRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        var semChat = campanha.OpcoesDeRegras.TemRegra(OpcoesDeRegras.SemChat);
        var mudou = campanha.MudarOpcoesDeRegras(
            new OpcoesDeRegras(
                request.PermitirAtributosRolados!.Value,
                request.PermitirPvRolado!.Value,
                [.. request.RegrasOpcionais!.Select(regra => regra.Trim())],
                request.PermitirRolagensEscondidas ?? campanha.OpcoesDeRegras.PermitirRolagensEscondidas,
                request.Epoca ?? campanha.OpcoesDeRegras.Epoca,
                campanha.OpcoesDeRegras.FaseDeDesenvolvimento));
        if (mudou)
        {
            await campanhas.SalvarAlteracoesAsync(cancellationToken);
            await eventos.OpcoesDeRegrasMudaramAsync(campanhaId, OpcoesDeRegrasResponse.De(campanha.OpcoesDeRegras), cancellationToken);
            if (semChat != campanha.OpcoesDeRegras.TemRegra(OpcoesDeRegras.SemChat))
            {
                await chat.AvisarMudancaAsync(campanhaId, cancellationToken);
            }
        }

        return await DetalheAsync(await RecarregarAsync(campanhaId, cancellationToken), userId, cancellationToken);
    }

    /// <summary>
    /// Só o mestre (Call of Cthulhu). Abre a fase de desenvolvimento para a mesa (com a hora de agora, que vira o id da fase:
    /// abrir de novo começa outra) ou fecha. Fica nas regras da mesa (JSONB, sem migration) e avisa com o RuleOptionsChanged.
    /// Quem rola e aplica é o front, na ficha de cada jogador.
    /// </summary>
    public async Task<Resultado<CampanhaDetalheResponse>> MudarFaseDeDesenvolvimentoAsync(
        Guid userId, Guid campanhaId, FaseDeDesenvolvimentoRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        var fase = request.Aberta!.Value ? relogio.GetUtcNow() : (DateTimeOffset?)null;
        if (campanha.MudarOpcoesDeRegras(campanha.OpcoesDeRegras with { FaseDeDesenvolvimento = fase }))
        {
            await campanhas.SalvarAlteracoesAsync(cancellationToken);
            await eventos.OpcoesDeRegrasMudaramAsync(campanhaId, OpcoesDeRegrasResponse.De(campanha.OpcoesDeRegras), cancellationToken);
        }

        return await DetalheAsync(await RecarregarAsync(campanhaId, cancellationToken), userId, cancellationToken);
    }

    /// <summary>
    /// Só o mestre, com o nome da campanha e a frase de confirmação. Apaga a campanha com os jogadores e as posições
    /// nas grades, os convites e os documentos, apaga do storage a capa, o banner, a imagem do mapa e as imagens dos documentos que nenhum
    /// outro documento usa, e avisa os jogadores (nº 18), quem tinha convite pendente (nº 12) e o grupo da campanha
    /// (CampaignDeleted).
    /// </summary>
    public async Task<Resultado<Vazio>> ExcluirAsync(
        Guid userId, Guid campanhaId, ExcluirCampanhaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        if (!ConfirmacaoDeExclusao.Confere(campanha.Nome, request.ConfirmacaoNome, request.ConfirmacaoFrase))
        {
            return ErrosDeCampanha.ConfirmacaoIncorreta;
        }

        // Os jogadores, o nome do mestre e quem tinha convite pendente, antes que o cascade apague tudo.
        var guardada = await RecarregarAsync(campanhaId, cancellationToken);
        var avisosDeConvite = await convites.AvisosDeCampanhaExcluidaAsync(campanha, cancellationToken);
        await ApagarAsync(campanha, cancellationToken);

        foreach (var jogador in guardada.Jogadores)
        {
            await notificador.NotificarAsync(
                jogador.Pessoa.Id, new CampanhaExcluida(campanha.Nome, guardada.Mestre.Nome), cancellationToken);
        }

        foreach (var aviso in avisosDeConvite)
        {
            await notificador.NotificarAsync(aviso.UserId, aviso.Aviso, cancellationToken);
        }

        return Vazio.Valor;
    }

    /// <summary>
    /// Apaga a campanha, o que é dela no storage e no disco, a chamada e o chat, e manda o CampaignDeleted. Não avisa ninguém
    /// pelo sininho. Usada na exclusão pelo mestre e no fim do prazo de uma campanha cancelada.
    /// </summary>
    public async Task ApagarAsync(Campanha campanha, CancellationToken cancellationToken)
    {
        var campanhaId = campanha.Id;
        var imagensDosDocumentosDaCampanha = (await documentos.ConteudosAsync(campanhaId, cancellationToken))
            .SelectMany(imagensDosDocumentos.Paths)
            .ToHashSet();
        var imagemDoMapa = await mapa.ImagemAsync(campanhaId, cancellationToken);
        var fotosDosMembros = await campanhas.PathsDasFotosAsync(campanhaId, cancellationToken);
        var musicasDaCampanha = await musicas.ListarAsync(campanhaId, cancellationToken);

        var imagensDosMapas = await imagensDosMapasMentais.PathsAsync(campanhaId, null, cancellationToken);

        var depoisDoChat = await chat.PrepararExclusaoAsync(campanhaId, cancellationToken);

        // Antes de excluir: os avisos da chamada são achados pelos membros.
        await chamadas.EncerrarAsync(campanhaId, cancellationToken);

        campanhas.Remover(campanha);
        await campanhas.SalvarAlteracoesAsync(cancellationToken);

        await ApagarImagensAsync([campanha.CapaPath, campanha.BannerPath, imagemDoMapa, .. fotosDosMembros], cancellationToken);
        foreach (var musica in musicasDaCampanha)
        {
            if (musica.Arquivo is { } arquivo)
            {
                arquivosDeMusica.Apagar(arquivo);
            }
        }

        await imagensDosMapasMentais.ApagarSemUsoAsync(imagensDosMapas, cancellationToken);
        await imagensDosDocumentos.ApagarSemUsoAsync(imagensDosDocumentosDaCampanha, cancellationToken);
        await eventos.CampanhaExcluidaAsync(campanha.Id, campanha.Nome, cancellationToken);
        await depoisDoChat(cancellationToken);
    }

    public async Task<IReadOnlyList<CampanhaCardResponse>> ListarAsync(Guid userId, CancellationToken cancellationToken)
    {
        var lista = await campanhas.ListarDoUsuarioAsync(userId, cancellationToken);
        var proximas = await sessoes.ProximasAsync([.. lista.Select(c => c.Campanha.Id)], relogio.GetUtcNow(), cancellationToken);
        return [.. lista.Select(c => Card(c, userId, proximas.GetValueOrDefault(c.Campanha.Id)))];
    }

    public async Task<Resultado<CampanhaDetalheResponse>> DetalheAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var guardada = await DeMembroAsync(userId, campanhaId, cancellationToken);
        return guardada.Sucesso ? await DetalheAsync(guardada.Valor!, userId, cancellationToken) : guardada.Erro!;
    }

    /// <summary>
    /// O mestre primeiro (entrou na criação da campanha), depois os jogadores na ordem em que entraram, cada um com a
    /// presença nas sessões jogadas.
    /// </summary>
    public async Task<Resultado<MembroDaCampanhaResponse[]>> MembrosAsync(
        Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var guardada = await DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!guardada.Sucesso)
        {
            return guardada.Erro!;
        }

        var (campanha, mestre, jogadores) = (guardada.Valor!.Campanha, guardada.Valor.Mestre, guardada.Valor.Jogadores);
        var agora = relogio.GetUtcNow();
        var presencas = await sessoes.PresencasAsync(campanhaId, agora, cancellationToken);
        var ultimas = await rolagens.UltimasPublicasAsync(campanhaId, agora - RegrasDeRolagem.Retencao, cancellationToken);
        MembroDaCampanhaResponse[] membros =
        [
            Membro(mestre, PapeisNaCampanha.Mestre, campanha.CreatedAt, presenca: null, ultimas.GetValueOrDefault(mestre.Id)),
            .. jogadores.Select(j => Membro(
                j.Pessoa,
                PapeisNaCampanha.Jogador,
                j.EntrouEm,
                presencas.GetValueOrDefault(j.Pessoa.Id) ?? new PresencaResponse(Foi: 0, Total: 0),
                ultimas.GetValueOrDefault(j.Pessoa.Id))),
        ];
        return membros;
    }

    /// <summary>
    /// Cada membro (o mestre também) troca só a própria foto nesta campanha; null volta para a do perfil. A foto antiga
    /// sai do storage, e quem está com a campanha, o chat ou a chamada abertos recebe a nova.
    /// </summary>
    public async Task<Resultado<MembroDaCampanhaResponse>> TrocarFotoAsync(
        Guid userId, Guid campanhaId, TrocarFotoNaCampanhaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var nova = request.AvatarPath;
        if (nova is not null && !CaminhoDeAvatar.PertenceAo(userId, nova))
        {
            return ErrosDeCampanha.FotoForaDaPasta;
        }

        var foto = await campanhas.FotoAsync(campanhaId, userId, cancellationToken);
        var antiga = foto?.Path;
        if (nova is null)
        {
            if (foto is not null)
            {
                campanhas.Remover(foto);
            }
        }
        else if (foto is null)
        {
            campanhas.Adicionar(new FotoNaCampanha(campanhaId, userId, nova));
        }
        else
        {
            foto.Trocar(nova);
        }

        await campanhas.SalvarAlteracoesAsync(cancellationToken);

        var membros = await MembrosAsync(userId, campanhaId, cancellationToken);
        if (!membros.Sucesso)
        {
            return membros.Erro!;
        }

        var eu = membros.Valor!.Single(m => m.UserId == userId);
        if (antiga != nova)
        {
            await ApagarImagensAsync([antiga], cancellationToken);
            await eventos.MembroAtualizadoAsync(campanhaId, eu, cancellationToken);
            await chat.AvisarMudancaAsync(campanhaId, cancellationToken);
            await chamadas.TrocarFotoAsync(campanhaId, userId, eu.AvatarUrl, cancellationToken);
        }

        return eu;
    }

    private async Task<Resultado<CampanhaGuardada>> DeMembroAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken) is { } guardada
            ? guardada
            : ErrosDeCampanha.CampanhaNaoEncontrada;
    }

    // A campanha com as pessoas, logo depois de o acesso confirmar que ela existe.
    private async Task<CampanhaGuardada> RecarregarAsync(Guid campanhaId, CancellationToken cancellationToken) =>
        await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken)
            ?? throw new InvalidOperationException($"A campanha {campanhaId} sumiu no meio da requisição.");

    // A campanha já foi salva: um arquivo órfão no bucket não justifica falhar a requisição.
    private async Task ApagarImagensAsync(IEnumerable<string?> paths, CancellationToken cancellationToken)
    {
        foreach (var path in paths.OfType<string>())
        {
            try
            {
                await storage.ApagarAsync(path, cancellationToken);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Falha ao apagar a imagem de campanha {Path} do storage", path);
            }
        }
    }

    // Mesma regra do avatar: só vale imagem que o próprio usuário subiu (campaigns/{userId}/...).
    private static bool ImagensDoUsuario(Guid userId, params string?[] paths) =>
        paths.All(path => path is null || CaminhoDeImagemDeCampanha.PertenceAo(userId, path));

    private CampanhaCardResponse Card(CampanhaGuardada guardada, Guid userId, ProximaSessaoGuardada? proxima)
    {
        var campanha = guardada.Campanha;
        return new CampanhaCardResponse(
            campanha.Id,
            campanha.Nome,
            new SistemaDaCampanhaResponse(guardada.Sistema.Slug, guardada.Sistema.Nome),
            campanha.OwnerId == userId ? PapeisNaCampanha.Mestre : PapeisNaCampanha.Jogador,
            Url(campanha.CapaPath),
            Pessoa(guardada.Mestre),
            [.. guardada.Jogadores.Select(j => Pessoa(j.Pessoa))],
            proxima is null ? null : new ProximaSessaoResponse(proxima.Id, proxima.Titulo, proxima.Inicio, proxima.Fim));
    }

    private async Task<CampanhaDetalheResponse> DetalheAsync(CampanhaGuardada guardada, Guid userId, CancellationToken cancellationToken)
    {
        var campanha = guardada.Campanha;
        var agora = relogio.GetUtcNow();
        var proxima = (await sessoes.ProximasAsync([campanha.Id], agora, cancellationToken)).GetValueOrDefault(campanha.Id);
        var card = Card(guardada, userId, proxima);
        var jogadas = await sessoes.JogadasAsync(campanha.Id, agora, cancellationToken);
        var ultima = jogadas.FirstOrDefault();
        return new CampanhaDetalheResponse(
            card.Id,
            card.Nome,
            card.Sistema,
            card.Papel,
            card.CapaUrl,
            card.Mestre,
            card.Jogadores,
            proxima is null ? null : await ProximaSessaoAsync(proxima, cancellationToken),
            campanha.Descricao,
            Url(campanha.BannerPath),
            campanha.CreatedAt,
            new EstatisticasDaCampanhaResponse(
                jogadas.Count,
                Math.Round(jogadas.Sum(j => j.DuracaoMin) / 60.0, 1, MidpointRounding.AwayFromZero),
                await documentos.ContarVisiveisAsync(campanha.Id, userId, ehMestre: campanha.OwnerId == userId, cancellationToken)),
            ultima is null ? null : new OndeParamosResponse(ultima.Id, ultima.Titulo, ultima.Inicio, ultima.Resumo),
            await documentos.DiarioAsync(campanha.Id, cancellationToken),
            await atividades.UltimasAsync(campanha.Id, cancellationToken),
            campanha.OwnerId == userId ? null : await pedidosDeSaida.PendenteDoJogadorAsync(campanha.Id, userId, cancellationToken),
            await bandeja.BandejaAsync(campanha, userId, cancellationToken),
            OpcoesDeRegrasResponse.De(campanha.OpcoesDeRegras));
    }

    private async Task<ProximaSessaoDetalheResponse> ProximaSessaoAsync(ProximaSessaoGuardada proxima, CancellationToken cancellationToken)
    {
        var convidados = await sessoes.ConvidadosAsync(proxima.Id, cancellationToken);
        return new ProximaSessaoDetalheResponse(
            proxima.Id,
            proxima.Titulo,
            proxima.Inicio,
            proxima.Fim,
            proxima.DuracaoMin,
            new ContagemDeRespostasResponse(
                Vou: convidados.Count(c => c.Status == RespostaDaSessao.Vou),
                Talvez: convidados.Count(c => c.Status == RespostaDaSessao.Talvez),
                NaoVou: convidados.Count(c => c.Status == RespostaDaSessao.NaoVou),
                Pendente: convidados.Count(c => c.Status == RespostaDaSessao.Pendente)),
            [
                .. convidados.Select(c => new ConvidadoDaProximaResponse(
                    c.Pessoa.Id, c.Pessoa.Nome, c.Pessoa.Nick, Url(c.Pessoa.AvatarPath), c.Status.Texto())),
            ]);
    }

    private MembroDaCampanhaResponse Membro(
        PessoaGuardada pessoa, string papel, DateTimeOffset entrouEm, PresencaResponse? presenca, UltimaRolagemResponse? ultimaRolagem) =>
        MembroDaCampanhaResponse.De(pessoa, papel, entrouEm, presenca, ultimaRolagem, Url);

    private PessoaDaCampanhaResponse Pessoa(PessoaGuardada pessoa) => new(pessoa.Id, pessoa.Nome, pessoa.Nick, Url(pessoa.AvatarPath));

    private string? Url(string? path) => path is null ? null : storage.ObterUrlPublica(path);
}
