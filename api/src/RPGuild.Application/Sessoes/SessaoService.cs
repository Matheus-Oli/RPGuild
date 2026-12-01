using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Sessoes;

namespace RPGuild.Application.Sessoes;

/// <summary>
/// Sessões da campanha e a agenda. Só o mestre marca, edita, cancela e escolhe os convidados (jogadores da campanha);
/// só o convidado responde. Todo membro vê as sessões da campanha; a agenda mostra só as do usuário (mestre ou
/// convidado). Quem não é da campanha não fica sabendo que a sessão existe (404).
/// </summary>
public sealed class SessaoService(
    ISessaoRepository sessoes,
    ICampanhaRepository campanhas,
    AcessoACampanha acessos,
    INotificador notificador,
    EventosDaSessao eventos,
    LembretesDaSessao lembretes,
    AtividadesDaCampanha atividades,
    ITransacao transacao,
    IIdentityService identity,
    IStorageService storage,
    TimeProvider relogio)
{
    /// <summary>
    /// Quantas sessões agendadas que ainda não passaram têm o usuário como convidado (a prévia da saída de player).
    /// </summary>
    public async Task<int> ContarFuturasDoConvidadoAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken) =>
        (await sessoes.FuturasDoConvidadoAsync(campanhaId, userId, relogio.GetUtcNow(), cancellationToken)).Count;

    /// <summary>
    /// Na saída do jogador, dentro da transação dela: ele sai dos convites das sessões agendadas que ainda não passaram.
    /// Os das passadas (e das canceladas) ficam, para o histórico e a presença. Não sai o aviso nº 22, e os lembretes
    /// não mudam (os destinatários saem na hora do envio). Devolve o que mandar depois de confirmar: o SessionChanged
    /// "convidados" de cada sessão.
    /// </summary>
    public async Task<Func<CancellationToken, Task>> TirarDasFuturasAsync(
        Guid campanhaId, Guid userId, CancellationToken cancellationToken)
    {
        var futuras = await sessoes.FuturasDoConvidadoAsync(campanhaId, userId, relogio.GetUtcNow(), cancellationToken);
        if (futuras.Count > 0)
        {
            await sessoes.RemoverConvitesAsync([.. futuras.Select(s => s.Id)], userId, cancellationToken);
        }

        return async depoisCancellationToken =>
        {
            foreach (var sessao in futuras)
            {
                await eventos.SessaoMudouAsync(sessao, TiposDeMudancaDeSessao.Convidados, depoisCancellationToken);
            }
        };
    }

    /// <summary>
    /// Só o mestre, convidando só jogadores da campanha. A sessão, a atividade "sessao_marcada" e os lembretes entram
    /// juntos. Depois de gravar, os convidados recebem o aviso nº 19, e quem passou a ter conflito de horário
    /// (convidados e mestre), o nº 26. O request já chega validado.
    /// </summary>
    public async Task<Resultado<SessaoResponse>> CriarAsync(
        Guid userId, Guid campanhaId, CriarSessaoRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var convidados = request.Convidados ?? [];
        if (await ConvidadosInvalidosAsync(campanhaId, userId, convidados, cancellationToken) is { } invalidos)
        {
            return invalidos;
        }

        var agora = relogio.GetUtcNow();
        var sessao = Sessao.Criar(
            campanhaId,
            request.Titulo.Trim(),
            RegrasDeSessao.TextoOpcional(request.Descricao),
            RegrasDeSessao.TextoOpcional(request.Resumo),
            RegrasDeSessao.EmUtc(request.InicioComFuso!.Value),
            request.DuracaoMin,
            agora);
        var autor = await AutorAsync(userId, cancellationToken);
        await transacao.ExecutarAsync(
            async () =>
            {
                await sessoes.AdicionarAsync(sessao, cancellationToken);
                foreach (var convidado in convidados)
                {
                    await sessoes.AdicionarConviteAsync(ConviteDeSessao.Criar(sessao.Id, convidado, agora), cancellationToken);
                }

                await atividades.RegistrarAsync(
                    campanhaId,
                    autor,
                    TiposDeAtividade.SessaoMarcada,
                    new { SessaoId = sessao.Id, sessao.Titulo, sessao.Inicio },
                    cancellationToken);
                await lembretes.AgendarAsync(sessao, cancellationToken);
                await sessoes.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        var criada = await BuscarGravadaAsync(sessao.Id, cancellationToken);
        await eventos.SessaoMudouAsync(sessao, TiposDeMudancaDeSessao.Criada, cancellationToken);
        if (!sessao.JaPassou(agora))
        {
            await AvisarConvidadosAsync(criada, convidados, cancellationToken);
            await AvisarConflitosNovosAsync(criada, [criada.Mestre.Id, .. convidados], horarioAntes: null, cancellationToken);
        }

        return await RespostaAsync(criada, userId, agora, cancellationToken);
    }

    /// <summary>
    /// Qualquer membro. <paramref name="futuras"/>: as agendadas que ainda não passaram, da mais próxima para a mais
    /// distante; senão, as que já passaram, da mais recente para a mais antiga. As canceladas não aparecem.
    /// </summary>
    public async Task<Resultado<SessaoResponse[]>> ListarDaCampanhaAsync(
        Guid userId, Guid campanhaId, bool futuras, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var agora = relogio.GetUtcNow();
        var lista = await sessoes.ListarDaCampanhaAsync(campanhaId, agora, futuras, cancellationToken);
        return await RespostasAsync(lista, userId, agora, cancellationToken);
    }

    /// <summary>
    /// A agenda do usuário: as sessões não canceladas em que ele é mestre ou convidado que se sobrepõem ao intervalo,
    /// por início. O request já chega validado (from e to com fuso, no máximo 62 dias).
    /// </summary>
    public async Task<SessaoResponse[]> AgendaAsync(Guid userId, AgendaRequest request, CancellationToken cancellationToken)
    {
        var agora = relogio.GetUtcNow();
        var lista = await sessoes.AgendaAsync(
            userId, RegrasDeSessao.EmUtc(request.Inicio!.Value), RegrasDeSessao.EmUtc(request.Fim!.Value), cancellationToken);
        return await RespostasAsync(lista, userId, agora, cancellationToken);
    }

    /// <summary>
    /// Qualquer membro da campanha, inclusive para a sessão cancelada (o link do aviso continua abrindo).
    /// </summary>
    public async Task<Resultado<SessaoResponse>> DetalheAsync(Guid userId, Guid sessaoId, CancellationToken cancellationToken)
    {
        var guardada = await DeMembroAsync(userId, sessaoId, cancellationToken);
        if (!guardada.Sucesso)
        {
            return guardada.Erro!;
        }

        return await RespostaAsync(guardada.Valor!, userId, relogio.GetUtcNow(), cancellationToken);
    }

    /// <summary>
    /// Só o mestre, mesmo com a sessão passada; cancelada dá 409. As respostas continuam como estavam. Se mudou o
    /// título, o início ou a duração, os convidados recebem o aviso nº 20; se mudou o horário, quem passou a ter
    /// conflito (mestre e convidados) recebe o nº 26. Sessão passada não gera aviso. Mudou o início: atividade
    /// "sessao_remarcada"; mudou o horário: os lembretes são agendados de novo.
    /// </summary>
    public async Task<Resultado<SessaoResponse>> EditarAsync(
        Guid userId, Guid sessaoId, EditarSessaoRequest request, CancellationToken cancellationToken)
    {
        var guardada = await DeMestreAsync(userId, sessaoId, cancellationToken);
        if (!guardada.Sucesso)
        {
            return guardada.Erro!;
        }

        var sessao = guardada.Valor!.Sessao;
        var horarioAntes = (sessao.Inicio, sessao.Fim);
        var agora = relogio.GetUtcNow();
        var mudancas = sessao.Editar(
            request.Titulo.Trim(),
            RegrasDeSessao.TextoOpcional(request.Descricao),
            RegrasDeSessao.TextoOpcional(request.Resumo),
            RegrasDeSessao.EmUtc(request.InicioComFuso!.Value),
            request.DuracaoMin,
            agora);
        if (!mudancas.Alguma)
        {
            return await RespostaAsync(guardada.Valor, userId, agora, cancellationToken);
        }

        IReadOnlyList<string> jobsAntigos = [];
        var autor = await AutorAsync(userId, cancellationToken);
        await transacao.ExecutarAsync(
            async () =>
            {
                if (sessao.Inicio != horarioAntes.Inicio)
                {
                    await atividades.RegistrarAsync(
                        sessao.CampaignId,
                        autor,
                        TiposDeAtividade.SessaoRemarcada,
                        new { SessaoId = sessao.Id, sessao.Titulo, InicioAntigo = horarioAntes.Inicio, sessao.Inicio },
                        cancellationToken);
                }

                if (mudancas.Horario)
                {
                    jobsAntigos = await lembretes.AgendarAsync(sessao, cancellationToken);
                }

                await sessoes.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        lembretes.Desagendar(jobsAntigos);
        await eventos.SessaoMudouAsync(sessao, TiposDeMudancaDeSessao.Alterada, cancellationToken);

        if (!sessao.JaPassou(agora))
        {
            if (mudancas.Avisa)
            {
                await AvisarTodosOsConvidadosAsync(guardada.Valor, AvisosDaSessao.Alterada, cancellationToken);
            }

            if (mudancas.Horario)
            {
                await AvisarConflitosNovosAsync(guardada.Valor, Participantes(guardada.Valor), horarioAntes, cancellationToken);
            }
        }

        return await RespostaAsync(guardada.Valor, userId, agora, cancellationToken);
    }

    /// <summary>
    /// Só o mestre. A lista é a nova lista completa: quem entrou recebe o aviso nº 19 (e o nº 26, se passou a ter
    /// conflito), e quem saiu, o nº 22, e some da agenda dele. Sessão passada não gera aviso.
    /// </summary>
    public async Task<Resultado<SessaoResponse>> MudarConvidadosAsync(
        Guid userId, Guid sessaoId, MudarConvidadosRequest request, CancellationToken cancellationToken)
    {
        var guardada = await DeMestreAsync(userId, sessaoId, cancellationToken);
        if (!guardada.Sucesso)
        {
            return guardada.Erro!;
        }

        var sessao = guardada.Valor!.Sessao;
        if (await ConvidadosInvalidosAsync(sessao.CampaignId, userId, request.UserIds, cancellationToken) is { } invalidos)
        {
            return invalidos;
        }

        var agora = relogio.GetUtcNow();
        var atuais = guardada.Valor.Convidados.Select(c => c.Pessoa.Id).ToHashSet();
        var entraram = request.UserIds.Where(id => !atuais.Contains(id)).ToList();
        var sairam = guardada.Valor.Convidados.Where(c => !request.UserIds.Contains(c.Pessoa.Id)).ToList();
        if (entraram.Count == 0 && sairam.Count == 0)
        {
            return await RespostaAsync(guardada.Valor, userId, agora, cancellationToken);
        }

        foreach (var convidado in entraram)
        {
            await sessoes.AdicionarConviteAsync(ConviteDeSessao.Criar(sessao.Id, convidado, agora), cancellationToken);
        }

        foreach (var saiu in sairam)
        {
            sessoes.RemoverConvite(saiu.Convite);
        }

        try
        {
            await sessoes.SalvarAlteracoesAsync(cancellationToken);
        }
        catch (SessaoMudouAoMesmoTempoException)
        {
            return ErrosDeSessao.MudouAoMesmoTempo;
        }

        var atualizada = await BuscarGravadaAsync(sessao.Id, cancellationToken);
        await eventos.SessaoMudouAsync(sessao, TiposDeMudancaDeSessao.Convidados, cancellationToken);
        if (!sessao.JaPassou(agora))
        {
            await AvisarConvidadosAsync(atualizada, entraram, cancellationToken);
            await AvisarConflitosNovosAsync(atualizada, entraram, horarioAntes: null, cancellationToken);
            foreach (var saiu in sairam)
            {
                await notificador.NotificarAsync(saiu.Pessoa.Id, AvisosDaSessao.Removido(atualizada), cancellationToken);
            }
        }

        return await RespostaAsync(atualizada, userId, agora, cancellationToken);
    }

    /// <summary>
    /// Só o mestre, mesmo com a sessão passada. Ela some das listas, mas continua no banco (o GET dela devolve o status
    /// "cancelada"). Atividade "sessao_cancelada", os lembretes não enviados saem e os convidados recebem o aviso nº 21.
    /// </summary>
    public async Task<Resultado<Vazio>> CancelarAsync(Guid userId, Guid sessaoId, CancellationToken cancellationToken)
    {
        var guardada = await DeMestreAsync(userId, sessaoId, cancellationToken);
        if (!guardada.Sucesso)
        {
            return guardada.Erro!;
        }

        var sessao = guardada.Valor!.Sessao;
        var autor = await AutorAsync(userId, cancellationToken);
        IReadOnlyList<string> jobs = [];
        await transacao.ExecutarAsync(
            async () =>
            {
                sessao.Cancelar(relogio.GetUtcNow());
                await atividades.RegistrarAsync(
                    sessao.CampaignId,
                    autor,
                    TiposDeAtividade.SessaoCancelada,
                    new { SessaoId = sessao.Id, sessao.Titulo, sessao.Inicio },
                    cancellationToken);
                jobs = await lembretes.CancelarAsync(sessao.Id, cancellationToken);
                await sessoes.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        lembretes.Desagendar(jobs);
        await eventos.SessaoMudouAsync(sessao, TiposDeMudancaDeSessao.Cancelada, cancellationToken);
        await AvisarTodosOsConvidadosAsync(guardada.Valor, AvisosDaSessao.Cancelada, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Só o convidado (mestre e jogador não convidado: 403), com a sessão agendada e que ainda não passou (409). Pode
    /// trocar a resposta quantas vezes quiser. Se o status ou o motivo mudou, o mestre recebe o aviso nº 23.
    /// </summary>
    public async Task<Resultado<SessaoResponse>> ResponderAsync(
        Guid userId, Guid sessaoId, ResponderSessaoRequest request, CancellationToken cancellationToken)
    {
        var guardada = await DeMembroAsync(userId, sessaoId, cancellationToken);
        if (!guardada.Sucesso)
        {
            return guardada.Erro!;
        }

        var sessao = guardada.Valor!.Sessao;
        if (guardada.Valor.Convidado(userId) is not { } convidado)
        {
            return ErrosDeSessao.SoOConvidado;
        }

        var agora = relogio.GetUtcNow();
        if (sessao.EstaCancelada)
        {
            return ErrosDeSessao.SessaoCancelada;
        }

        if (sessao.JaPassou(agora))
        {
            return ErrosDeSessao.SessaoPassada;
        }

        var convite = convidado.Convite;
        if (convite.Responder(TextoDaResposta.Ler(request.Status), RegrasDeSessao.TextoOpcional(request.Motivo), agora))
        {
            try
            {
                await sessoes.SalvarAlteracoesAsync(cancellationToken);
            }
            catch (SessaoMudouAoMesmoTempoException)
            {
                // O mestre tirou o convidado da lista ao mesmo tempo.
                return ErrosDeSessao.MudouAoMesmoTempo;
            }

            var quem = convidado.Pessoa;
            await notificador.NotificarAsync(
                guardada.Valor.Mestre.Id,
                new RespostaDeSessao(
                    sessao.Id,
                    sessao.Titulo,
                    sessao.CampaignId,
                    guardada.Valor.CampanhaNome,
                    sessao.Inicio,
                    sessao.DuracaoMin,
                    quem.Id,
                    quem.Nome,
                    quem.Nick,
                    convite.Status.Texto(),
                    convite.Motivo),
                cancellationToken);
            await eventos.SessaoMudouAsync(sessao, TiposDeMudancaDeSessao.Resposta, cancellationToken);
        }

        return await RespostaAsync(guardada.Valor, userId, agora, cancellationToken);
    }

    // Quem não é da campanha não fica sabendo que a sessão existe.
    private async Task<Resultado<SessaoGuardada>> DeMembroAsync(Guid userId, Guid sessaoId, CancellationToken cancellationToken)
    {
        var guardada = await sessoes.BuscarAsync(sessaoId, cancellationToken);
        if (guardada is null || !(await acessos.DeMembroAsync(userId, guardada.Sessao.CampaignId, cancellationToken)).Sucesso)
        {
            return ErrosDeSessao.SessaoNaoEncontrada;
        }

        return guardada;
    }

    // Jogador: 403; quem não é da campanha: 404; sessão cancelada: 409.
    private async Task<Resultado<SessaoGuardada>> DeMestreAsync(Guid userId, Guid sessaoId, CancellationToken cancellationToken)
    {
        var guardada = await sessoes.BuscarAsync(sessaoId, cancellationToken);
        if (guardada is null)
        {
            return ErrosDeSessao.SessaoNaoEncontrada;
        }

        var acesso = await acessos.DeMestreAsync(userId, guardada.Sessao.CampaignId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!.Tipo == TipoErro.NaoEncontrado ? ErrosDeSessao.SessaoNaoEncontrada : acesso.Erro;
        }

        return guardada.Sessao.EstaCancelada ? ErrosDeSessao.SessaoCancelada : guardada;
    }

    // Só jogadores da campanha; o mestre não é convidado. Devolve o 400 com todos os recusados, ou null.
    private async Task<Erro?> ConvidadosInvalidosAsync(
        Guid campanhaId, Guid mestreId, IReadOnlyList<Guid> userIds, CancellationToken cancellationToken)
    {
        if (userIds.Count == 0)
        {
            return null;
        }

        var campanha = await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken)
            ?? throw new InvalidOperationException($"A campanha {campanhaId} sumiu no meio da requisição.");
        var jogadores = campanha.Jogadores.Select(j => j.Pessoa.Id).ToHashSet();
        var invalidos = userIds
            .Where(id => !jogadores.Contains(id))
            .Select(id => new ConvidadoInvalido(id, id == mestreId ? MotivosDeConvidadoDaSessao.Mestre : MotivosDeConvidadoDaSessao.NaoJogador))
            .ToList();
        return invalidos.Count == 0 ? null : ErrosDeSessao.ConvidadosInvalidos(invalidos);
    }

    // Quem fez, com o nome e o nick de agora, para o snapshot da atividade.
    private async Task<PessoaGuardada> AutorAsync(Guid userId, CancellationToken cancellationToken)
    {
        var perfil = await identity.BuscarPerfilAsync(userId, cancellationToken)
            ?? throw new InvalidOperationException($"O usuário {userId} sumiu no meio da requisição.");
        return new PessoaGuardada(perfil.Id, perfil.Nome, perfil.Nick, perfil.AvatarPath);
    }

    private async Task<SessaoGuardada> BuscarGravadaAsync(Guid sessaoId, CancellationToken cancellationToken) =>
        await sessoes.BuscarAsync(sessaoId, cancellationToken)
            ?? throw new InvalidOperationException($"A sessão {sessaoId} sumiu logo depois de gravada.");

    private static Guid[] Participantes(SessaoGuardada guardada) => [guardada.Mestre.Id, .. guardada.Convidados.Select(c => c.Pessoa.Id)];

    // Aviso nº 19, com o mestre de agora.
    private async Task AvisarConvidadosAsync(SessaoGuardada guardada, IEnumerable<Guid> convidados, CancellationToken cancellationToken)
    {
        var sessao = guardada.Sessao;
        foreach (var convidado in convidados)
        {
            await notificador.NotificarAsync(
                convidado,
                new ConvidadoParaSessao(
                    sessao.Id,
                    sessao.Titulo,
                    sessao.CampaignId,
                    guardada.CampanhaNome,
                    guardada.Mestre.Nome,
                    guardada.Mestre.Nick,
                    sessao.Inicio,
                    sessao.DuracaoMin),
                cancellationToken);
        }
    }

    private async Task AvisarTodosOsConvidadosAsync(
        SessaoGuardada guardada, Func<SessaoGuardada, Aviso> aviso, CancellationToken cancellationToken)
    {
        foreach (var convidado in guardada.Convidados)
        {
            await notificador.NotificarAsync(convidado.Pessoa.Id, aviso(guardada), cancellationToken);
        }
    }

    /// <summary>
    /// Aviso nº 26, um por sessão em conflito, para quem passou a ter conflito com esta sessão: todos os conflitos (sem
    /// <paramref name="horarioAntes"/>, quando a pessoa acabou de entrar) ou só os que não existiam no horário antigo.
    /// </summary>
    private async Task AvisarConflitosNovosAsync(
        SessaoGuardada guardada,
        IEnumerable<Guid> userIds,
        (DateTimeOffset Inicio, DateTimeOffset Fim)? horarioAntes,
        CancellationToken cancellationToken)
    {
        var sessao = guardada.Sessao;
        foreach (var userId in userIds)
        {
            var antes = horarioAntes is { } horario
                ? (await ConflitosAsync(userId, guardada, horario.Inicio, horario.Fim, cancellationToken)).Select(c => c.Id).ToHashSet()
                : [];
            foreach (var outra in await ConflitosAsync(userId, guardada, sessao.Inicio, sessao.Fim, cancellationToken))
            {
                if (antes.Contains(outra.Id))
                {
                    continue;
                }

                await notificador.NotificarAsync(
                    userId,
                    new ConflitoDeHorario(
                        sessao.Id,
                        sessao.Titulo,
                        sessao.CampaignId,
                        guardada.CampanhaNome,
                        sessao.Inicio,
                        sessao.DuracaoMin,
                        outra.Id,
                        outra.Titulo,
                        outra.CampanhaId,
                        outra.CampanhaNome,
                        outra.Inicio,
                        outra.DuracaoMin),
                    cancellationToken);
            }
        }
    }

    // As outras sessões do usuário que se sobrepõem a [inicio, fim). Nenhuma se ele não participa desta (ou respondeu
    // nao_vou nela) ou se ela foi cancelada.
    private async Task<IReadOnlyList<SessaoNaAgenda>> ConflitosAsync(
        Guid userId, SessaoGuardada guardada, DateTimeOffset inicio, DateTimeOffset fim, CancellationToken cancellationToken)
    {
        if (!TemCompromisso(guardada, userId))
        {
            return [];
        }

        var compromissos = await sessoes.CompromissosAsync(userId, inicio, fim, cancellationToken);
        return Sobrepostas(compromissos, guardada.Sessao.Id, inicio, fim);
    }

    private static bool TemCompromisso(SessaoGuardada guardada, Guid userId) =>
        !guardada.Sessao.EstaCancelada
        && (guardada.Mestre.Id == userId || guardada.Convidado(userId) is { Convite.Status: not RespostaDaSessao.NaoVou });

    private static SessaoNaAgenda[] Sobrepostas(
        IEnumerable<SessaoNaAgenda> compromissos, Guid sessaoId, DateTimeOffset inicio, DateTimeOffset fim) =>
    [
        .. compromissos
            .Where(c => c.Id != sessaoId && Sessao.SeSobrepoem(inicio, fim, c.Inicio, c.Fim))
            .OrderBy(c => c.Inicio)
            .ThenBy(c => c.Id),
    ];

    private async Task<SessaoResponse> RespostaAsync(
        SessaoGuardada guardada, Guid userId, DateTimeOffset agora, CancellationToken cancellationToken) =>
        (await RespostasAsync([guardada], userId, agora, cancellationToken))[0];

    // Os conflitos de todas as sessões da lista saem de uma consulta só.
    private async Task<SessaoResponse[]> RespostasAsync(
        IReadOnlyList<SessaoGuardada> lista, Guid userId, DateTimeOffset agora, CancellationToken cancellationToken)
    {
        var comCompromisso = lista.Where(g => TemCompromisso(g, userId)).Select(g => g.Sessao).ToList();
        IReadOnlyList<SessaoNaAgenda> compromissos = comCompromisso.Count == 0
            ? []
            : await sessoes.CompromissosAsync(
                userId, comCompromisso.Min(s => s.Inicio), comCompromisso.Max(s => s.Fim), cancellationToken);

        return
        [
            .. lista.Select(g => Resposta(
                g,
                userId,
                agora,
                TemCompromisso(g, userId) ? Sobrepostas(compromissos, g.Sessao.Id, g.Sessao.Inicio, g.Sessao.Fim) : [])),
        ];
    }

    private SessaoResponse Resposta(SessaoGuardada guardada, Guid userId, DateTimeOffset agora, IReadOnlyList<SessaoNaAgenda> conflitos)
    {
        var sessao = guardada.Sessao;
        var passada = sessao.JaPassou(agora);
        var minha = guardada.Convidado(userId)?.Convite;
        var respostas = guardada.Convidados.Select(c => c.Convite.Status).ToList();
        return new SessaoResponse(
            sessao.Id,
            new CampanhaDaSessaoResponse(sessao.CampaignId, guardada.CampanhaNome),
            sessao.Titulo,
            sessao.Descricao,
            sessao.Resumo,
            sessao.Inicio,
            sessao.Fim,
            sessao.DuracaoMin,
            sessao.Status.Texto(),
            passada,
            Pessoa(guardada.Mestre),
            SouMestre: guardada.Mestre.Id == userId,
            minha is null ? null : new MinhaRespostaResponse(minha.Status.Texto(), minha.Motivo),
            PodeResponder: minha is not null && !sessao.EstaCancelada && !passada,
            [.. conflitos.Select(c => new ConflitoResponse(c.Id, c.Titulo, c.CampanhaNome, c.Inicio, c.Fim))],
            [
                .. guardada.Convidados.Select(c => new ConvidadoDaSessaoResponse(
                    c.Pessoa.Id,
                    c.Pessoa.Nome,
                    c.Pessoa.Nick,
                    Url(c.Pessoa.AvatarPath),
                    c.Convite.Status.Texto(),
                    c.Convite.Motivo,
                    c.Convite.RespondedAt)),
            ],
            new ContagemDeRespostasResponse(
                Vou: respostas.Count(r => r == RespostaDaSessao.Vou),
                Talvez: respostas.Count(r => r == RespostaDaSessao.Talvez),
                NaoVou: respostas.Count(r => r == RespostaDaSessao.NaoVou),
                Pendente: respostas.Count(r => r == RespostaDaSessao.Pendente)));
    }

    private PessoaDaCampanhaResponse Pessoa(PessoaGuardada pessoa) => new(pessoa.Id, pessoa.Nome, pessoa.Nick, Url(pessoa.AvatarPath));

    private string? Url(string? path) => path is null ? null : storage.ObterUrlPublica(path);

    // Os avisos nº 20, 21 e 22 levam os mesmos dados: a sessão como está e a campanha com o nome de agora.
    private static class AvisosDaSessao
    {
        public static Aviso Alterada(SessaoGuardada g) =>
            new SessaoAlterada(g.Sessao.Id, g.Sessao.Titulo, g.Sessao.CampaignId, g.CampanhaNome, g.Sessao.Inicio, g.Sessao.DuracaoMin);

        public static Aviso Cancelada(SessaoGuardada g) =>
            new SessaoCancelada(g.Sessao.Id, g.Sessao.Titulo, g.Sessao.CampaignId, g.CampanhaNome, g.Sessao.Inicio, g.Sessao.DuracaoMin);

        public static Aviso Removido(SessaoGuardada g) =>
            new RemovidoDaSessao(g.Sessao.Id, g.Sessao.Titulo, g.Sessao.CampaignId, g.CampanhaNome, g.Sessao.Inicio, g.Sessao.DuracaoMin);
    }
}
