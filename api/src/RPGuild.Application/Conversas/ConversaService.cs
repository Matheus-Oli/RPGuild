using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Taberna;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

/// <summary>
/// As conversas (/api/conversations): privadas, de grupo e o chat de cada campanha. Tudo parte da participação de quem chama: para os outros, a conversa
/// "não existe" (404). No grupo, cada um só vê as mensagens desde que entrou.
/// </summary>
public sealed class ConversaService(
    IConversaRepository conversas,
    IIdentityService identity,
    IStorageService storage,
    EventosDasConversas eventos,
    AvisosDeMensagem avisos,
    IFilaDeAvisosDeMensagem filaDeAvisos,
    FotosDasConversas fotos,
    TimeProvider relogio)
{
    /// <summary>Quantas mensagens a pessoa manda na mesma conversa dentro da <see cref="Janela"/>.</summary>
    public const int MaximoNaJanela = 15;

    public static readonly TimeSpan Janela = TimeSpan.FromSeconds(10);

    public async Task<IReadOnlyList<ConversaResponse>> ListarAsync(Guid userId, CancellationToken cancellationToken) =>
        [.. (await conversas.ListarAsync(userId, conversaId: null, cancellationToken)).Select(Resposta)];

    public async Task<Resultado<ConversaResponse>> ObterAsync(Guid userId, Guid conversaId, CancellationToken cancellationToken)
    {
        var encontrada = await conversas.ListarAsync(userId, conversaId, cancellationToken);
        return encontrada.Count == 0 ? ErrosDeConversas.ConversaNaoEncontrada : Resposta(encontrada[0]);
    }

    /// <summary>
    /// O chat da campanha, para o mestre e os jogadores, mesmo sem mensagens. Desligado pelo mestre, não existe (404).
    /// </summary>
    public async Task<Resultado<ConversaResponse>> DaCampanhaAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken) =>
        await conversas.BuscarDaCampanhaAsync(campanhaId, cancellationToken) is { } chat
            ? await ObterAsync(userId, chat.Id, cancellationToken)
            : ErrosDeConversas.ConversaNaoEncontrada;

    /// <summary>
    /// A conversa com essa pessoa, criada agora se ainda não existe. Criar exige amizade; abrir a que já existe, não.
    /// </summary>
    public async Task<Resultado<ConversaResponse>> AbrirComAsync(Guid userId, Guid outro, CancellationToken cancellationToken)
    {
        if (outro == userId)
        {
            return ErrosDeConversas.NaoSaoAmigos;
        }

        var conversa = await conversas.BuscarDoParAsync(userId, outro, cancellationToken);
        if (conversa is null)
        {
            if (!await SaoAmigosAsync(userId, outro, cancellationToken))
            {
                return ErrosDeConversas.NaoSaoAmigos;
            }

            var agora = relogio.GetUtcNow();
            conversa = Conversa.EntreDois(userId, outro, agora);
            conversas.Adicionar(conversa);
            conversas.Adicionar(ParticipanteDaConversa.Entrar(conversa.Id, userId, agora));
            conversas.Adicionar(ParticipanteDaConversa.Entrar(conversa.Id, outro, agora));
            if (!await conversas.SalvarAsync(cancellationToken))
            {
                // Os dois abriram ao mesmo tempo: vale a que entrou antes.
                conversa = await conversas.BuscarDoParAsync(userId, outro, cancellationToken);
                if (conversa is null)
                {
                    return ErrosDeConversas.ConversaNaoEncontrada;
                }
            }
        }

        return await ObterAsync(userId, conversa.Id, cancellationToken);
    }

    public async Task<Resultado<ConversaResponse>> CriarGrupoAsync(
        Guid userId, CriarGrupoRequest request, CancellationToken cancellationToken)
    {
        var convidados = request.UserIds.Where(id => id != userId).Distinct().ToList();
        if (convidados.Count == 0 || (await conversas.AmigosEntreAsync(userId, convidados, cancellationToken)).Count != convidados.Count)
        {
            return ErrosDeConversas.SoAmigosNoGrupo;
        }

        var agora = relogio.GetUtcNow();
        var nome = RegrasDaConversa.Limpar(request.Nome);
        var grupo = Conversa.Grupo(userId, nome, agora);
        conversas.Adicionar(grupo);

        var dono = ParticipanteDaConversa.Entrar(grupo.Id, userId, agora);
        dono.LerAte(agora);
        conversas.Adicionar(dono);
        convidados.ForEach(id => conversas.Adicionar(ParticipanteDaConversa.Entrar(grupo.Id, id, agora)));
        conversas.Adicionar(MensagemDaConversa.Escrever(grupo.Id, userId, nome, agora, TipoDaMensagem.GrupoCriado));
        await conversas.SalvarAsync(cancellationToken);

        await eventos.MudouAsync([userId, .. convidados], grupo.Id, EventosDasConversas.Criada, cancellationToken);
        return await ObterAsync(userId, grupo.Id, cancellationToken);
    }

    public async Task<Resultado<ConversaResponse>> RenomearAsync(
        Guid userId, Guid conversaId, RenomearGrupoRequest request, CancellationToken cancellationToken)
    {
        var grupo = await BuscarGrupoDoDonoAsync(userId, conversaId, cancellationToken);
        if (!grupo.Sucesso)
        {
            return grupo.Erro!;
        }

        var nome = RegrasDaConversa.Limpar(request.Nome);
        if (nome != grupo.Valor!.Nome)
        {
            grupo.Valor.Renomear(nome);
            Registrar(grupo.Valor, userId, TipoDaMensagem.GrupoRenomeado, nome);
            await conversas.SalvarAsync(cancellationToken);
            await AvisarMudancaAsync(conversaId, cancellationToken);
        }

        return await ObterAsync(userId, conversaId, cancellationToken);
    }

    public async Task<Resultado<ConversaResponse>> AdicionarAsync(
        Guid userId, Guid conversaId, AdicionarAoGrupoRequest request, CancellationToken cancellationToken)
    {
        var grupo = await BuscarGrupoDoDonoAsync(userId, conversaId, cancellationToken);
        if (!grupo.Sucesso)
        {
            return grupo.Erro!;
        }

        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        var novos = request.UserIds.Distinct().Where(id => membros.All(m => m.UserId != id)).ToList();
        if (membros.Count + novos.Count > Conversa.MaximoDeMembros)
        {
            return ErrosDeConversas.GrupoCheio;
        }

        if ((await conversas.AmigosEntreAsync(userId, novos, cancellationToken)).Count != novos.Count)
        {
            return ErrosDeConversas.SoAmigosNoGrupo;
        }

        foreach (var id in novos)
        {
            var perfil = await identity.BuscarPerfilAsync(id, cancellationToken);
            conversas.Adicionar(ParticipanteDaConversa.Entrar(conversaId, id, relogio.GetUtcNow()));
            Registrar(grupo.Valor!, userId, TipoDaMensagem.Entrou, perfil?.Nome ?? string.Empty);
        }

        if (!await conversas.SalvarAsync(cancellationToken))
        {
            return ErrosDeConversas.MembrosMudaram;
        }

        await AvisarMudancaAsync(conversaId, cancellationToken);
        return await ObterAsync(userId, conversaId, cancellationToken);
    }

    /// <summary>
    /// Sair do grupo (a própria pessoa) ou tirar alguém dele (só o dono). Quando o dono sai, o grupo passa para quem está
    /// nele há mais tempo; quando sai o último, o grupo é apagado.
    /// </summary>
    public async Task<Resultado<Vazio>> TirarAsync(Guid userId, Guid conversaId, Guid membroId, CancellationToken cancellationToken)
    {
        var conversa = await conversas.BuscarAsync(conversaId, userId, cancellationToken);
        if (conversa is not { EhGrupo: true })
        {
            return ErrosDeConversas.ConversaNaoEncontrada;
        }

        if (membroId != userId && conversa.OwnerId != userId)
        {
            return ErrosDeConversas.SoODono;
        }

        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        if (membros.All(m => m.UserId != membroId))
        {
            return ErrosDeConversas.MembroNaoEncontrado;
        }

        if (membroId == userId)
        {
            Registrar(conversa, userId, TipoDaMensagem.Saiu, string.Empty);
        }
        else
        {
            var perfil = await identity.BuscarPerfilAsync(membroId, cancellationToken);
            Registrar(conversa, userId, TipoDaMensagem.Removido, perfil?.Nome ?? string.Empty);
        }

        var ficam = TirarMembro(conversa, membros, membroId);
        // Saiu o último: o grupo vai embora, com as fotos.
        var fotosDoGrupo = ficam.Count == 0 ? await conversas.FotosDaConversaAsync(conversaId, cancellationToken) : [];
        await conversas.SalvarAsync(cancellationToken);
        await fotos.ApagarSemUsoAsync(fotosDoGrupo);

        await eventos.MudouAsync([membroId], conversaId, EventosDasConversas.Excluida, cancellationToken);
        await eventos.MudouAsync(ficam, conversaId, EventosDasConversas.Atualizada, cancellationToken);
        await avisos.LimparAsync([membroId], conversaId, cancellationToken);
        return Vazio.Valor;
    }

    public async Task<Resultado<Vazio>> ExcluirGrupoAsync(Guid userId, Guid conversaId, CancellationToken cancellationToken)
    {
        var grupo = await BuscarGrupoDoDonoAsync(userId, conversaId, cancellationToken);
        if (!grupo.Sucesso)
        {
            return grupo.Erro!;
        }

        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        var fotosDoGrupo = await conversas.FotosDaConversaAsync(conversaId, cancellationToken);
        conversas.Remover(grupo.Valor!);
        await conversas.SalvarAsync(cancellationToken);
        await eventos.MudouAsync(Ids(membros), conversaId, EventosDasConversas.Excluida, cancellationToken);
        await avisos.LimparAsync(Ids(membros), conversaId, cancellationToken);
        await fotos.ApagarSemUsoAsync(fotosDoGrupo);
        return Vazio.Valor;
    }

    /// <summary>
    /// As mais novas primeiro, paginadas por cursor, desde a entrada da pessoa.
    /// </summary>
    public async Task<Resultado<PaginaDeMensagensResponse>> MensagensAsync(
        Guid userId, Guid conversaId, ListarMensagensRequest request, CancellationToken cancellationToken)
    {
        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        if (membros.FirstOrDefault(m => m.UserId == userId) is not { } eu)
        {
            return ErrosDeConversas.ConversaNaoEncontrada;
        }

        var limite = request.LimiteEfetivo;
        var apos = string.IsNullOrEmpty(request.Cursor) ? null : CursorDeNotificacoes.Decodificar(request.Cursor);

        // Uma a mais para saber se há próxima página.
        var encontradas = await conversas.MensagensAsync(conversaId, eu.EntrouEm, apos, limite + 1, cancellationToken);
        var pagina = encontradas.Take(limite).ToList();
        var proximo = encontradas.Count > limite
            ? new CursorDeNotificacoes(pagina[^1].Mensagem.CreatedAt, pagina[^1].Mensagem.Id).Codificar()
            : null;
        return new PaginaDeMensagensResponse([.. pagina.Select(Resposta)], proximo);
    }

    public async Task<Resultado<MensagemResponse>> EnviarAsync(
        Guid userId, Guid conversaId, EnviarMensagemRequest request, CancellationToken cancellationToken)
    {
        var conversa = await conversas.BuscarAsync(conversaId, userId, cancellationToken);
        if (conversa is null)
        {
            return ErrosDeConversas.ConversaNaoEncontrada;
        }

        if (request.Foto is not null && !FotosDasConversas.EhDe(userId, request.Foto.Path))
        {
            return ErrosDeConversas.FotoDeFora;
        }

        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        if (!await PodeEscreverAsync(conversa, membros, userId, cancellationToken))
        {
            return conversa.CampanhaId is null ? ErrosDeConversas.NaoSaoAmigos : ErrosDeConversas.ChatDesligado;
        }

        var agora = relogio.GetUtcNow();
        if (await conversas.ContarDoAutorAsync(conversaId, userId, agora - Janela, cancellationToken) >= MaximoNaJanela)
        {
            return ErrosDeConversas.Espere((int)Janela.TotalSeconds);
        }

        var foto = request.Foto is { } f ? new FotoDaMensagem(f.Path!, f.Largura, f.Altura) : null;
        var mensagem = MensagemDaConversa.Escrever(conversaId, userId, RegrasDaConversa.Limpar(request.Texto), agora, foto: foto);
        conversas.Adicionar(mensagem);
        conversa.TeveAtividade(agora);
        // Quem escreve já viu o que veio antes.
        membros.First(m => m.UserId == userId).LerAte(agora);
        await conversas.SalvarAsync(cancellationToken);

        var autor = await identity.BuscarPerfilAsync(userId, cancellationToken);
        if (autor is null)
        {
            return ErrosDeConversas.ConversaNaoEncontrada;
        }

        var resposta = Resposta(new MensagemDaLista(mensagem, new PessoaDaLista(autor.Id, autor.Nome, autor.Nick, autor.AvatarPath)));
        await eventos.MensagemAsync(Ids(membros), conversaId, resposta, cancellationToken);
        filaDeAvisos.Enfileirar(conversaId, mensagem.Id);
        return resposta;
    }

    /// <summary>
    /// Só o autor apaga, e para todo mundo. Apagar de novo não muda nada.
    /// </summary>
    public async Task<Resultado<Vazio>> ApagarMensagemAsync(
        Guid userId, Guid conversaId, Guid mensagemId, CancellationToken cancellationToken)
    {
        if (await conversas.BuscarAsync(conversaId, userId, cancellationToken) is null)
        {
            return ErrosDeConversas.ConversaNaoEncontrada;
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
            var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
            await eventos.ApagadaAsync(Ids(membros), conversaId, mensagemId, cancellationToken);
            await fotos.ApagarSemUsoAsync(foto is null ? [] : [foto]);
        }

        return Vazio.Valor;
    }

    public async Task<Resultado<Vazio>> LerAsync(
        Guid userId, Guid conversaId, LerConversaRequest request, CancellationToken cancellationToken)
    {
        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        if (membros.FirstOrDefault(m => m.UserId == userId) is not { } eu)
        {
            return ErrosDeConversas.ConversaNaoEncontrada;
        }

        var ate = relogio.GetUtcNow();
        if (request.MensagemId is { } mensagemId)
        {
            var mensagem = await conversas.BuscarMensagemAsync(conversaId, mensagemId, cancellationToken);
            if (mensagem is null || mensagem.CreatedAt < eu.EntrouEm)
            {
                return ErrosDeConversas.MensagemNaoEncontrada;
            }

            ate = mensagem.CreatedAt;
        }

        if (eu.LerAte(ate))
        {
            await conversas.SalvarAsync(cancellationToken);
            await eventos.LidaAsync(Ids(membros), conversaId, userId, ate, cancellationToken);
        }

        await avisos.LimparAsync([userId], conversaId, cancellationToken);

        return Vazio.Valor;
    }

    /// <summary>
    /// O "digitando" para os outros. Nada é gravado, e quem não pode escrever na conversa é ignorado.
    /// </summary>
    public async Task DigitandoAsync(Guid userId, Guid conversaId, CancellationToken cancellationToken)
    {
        var conversa = await conversas.BuscarAsync(conversaId, userId, cancellationToken);
        if (conversa is null)
        {
            return;
        }

        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        if (await PodeEscreverAsync(conversa, membros, userId, cancellationToken))
        {
            await eventos.DigitandoAsync([.. Ids(membros).Where(id => id != userId)], conversaId, userId, cancellationToken);
        }
    }

    /// <summary>
    /// Na exclusão da conta, dentro da transação dela: as conversas de dois somem, e a pessoa sai dos grupos (as mensagens
    /// dela vão junto com o usuário, pelo cascade). Devolve o que fazer depois de confirmar: os avisos e a exclusão das fotos.
    /// </summary>
    public async Task<Func<CancellationToken, Task>> TirarNaExclusaoDaContaAsync(Guid userId, CancellationToken cancellationToken)
    {
        List<(Guid ConversaId, IReadOnlyCollection<Guid> Para, string Acao)> avisos = [];
        var fotosDaConta = await conversas.FotosDaContaAsync(userId, cancellationToken);
        foreach (var (conversaId, outro) in await conversas.ApagarAsDeDoisAsync(userId, cancellationToken))
        {
            avisos.Add((conversaId, [outro], EventosDasConversas.Excluida));
        }

        foreach (var grupoId in await conversas.IdsDosGruposAsync(userId, cancellationToken))
        {
            var grupo = (await conversas.BuscarAsync(grupoId, userId, cancellationToken))!;
            var membros = await conversas.ParticipantesAsync(grupoId, cancellationToken);
            avisos.Add((grupoId, TirarMembro(grupo, membros, userId), EventosDasConversas.Atualizada));
        }

        await conversas.SalvarAsync(cancellationToken);
        return async ct =>
        {
            foreach (var (conversaId, para, acao) in avisos)
            {
                await eventos.MudouAsync(para, conversaId, acao, ct);
            }

            await fotos.ApagarSemUsoAsync(fotosDaConta);
        };
    }

    // Tira o membro e acerta o dono; sem ninguém, o grupo vai embora. Devolve quem fica.
    private IReadOnlyCollection<Guid> TirarMembro(Conversa grupo, IReadOnlyList<ParticipanteDaConversa> membros, Guid membroId)
    {
        var ficam = membros.Where(m => m.UserId != membroId).ToList();
        if (ficam.Count == 0)
        {
            conversas.Remover(grupo);
            return [];
        }

        conversas.Remover(membros.First(m => m.UserId == membroId));
        if (grupo.OwnerId == membroId)
        {
            grupo.PassarPara(ficam[0].UserId);
        }

        return Ids(ficam);
    }

    private void Registrar(Conversa grupo, Guid autorId, string tipo, string texto)
    {
        var agora = relogio.GetUtcNow();
        conversas.Adicionar(MensagemDaConversa.Escrever(grupo.Id, autorId, texto, agora, tipo));
        grupo.TeveAtividade(agora);
    }

    private async Task<Resultado<Conversa>> BuscarGrupoDoDonoAsync(Guid userId, Guid conversaId, CancellationToken cancellationToken)
    {
        var conversa = await conversas.BuscarAsync(conversaId, userId, cancellationToken);
        if (conversa is not { EhGrupo: true })
        {
            return ErrosDeConversas.ConversaNaoEncontrada;
        }

        return conversa.OwnerId == userId ? conversa : ErrosDeConversas.SoODono;
    }

    private async Task AvisarMudancaAsync(Guid conversaId, CancellationToken cancellationToken) =>
        await eventos.MudouAsync(
            Ids(await conversas.ParticipantesAsync(conversaId, cancellationToken)), conversaId, EventosDasConversas.Atualizada, cancellationToken);

    private async Task<bool> PodeEscreverAsync(
        Conversa conversa, IReadOnlyList<ParticipanteDaConversa> membros, Guid userId, CancellationToken cancellationToken) =>
        conversa.CampanhaId is { } campanhaId
            ? await conversas.ChatLigadoAsync(campanhaId, cancellationToken)
            : conversa.EhGrupo
                || (membros.FirstOrDefault(m => m.UserId != userId) is { } outro && await SaoAmigosAsync(userId, outro.UserId, cancellationToken));

    private async Task<bool> SaoAmigosAsync(Guid userId, Guid outro, CancellationToken cancellationToken) =>
        (await conversas.AmigosEntreAsync(userId, [outro], cancellationToken)).Count > 0;

    private static IReadOnlyCollection<Guid> Ids(IEnumerable<ParticipanteDaConversa> membros) => [.. membros.Select(m => m.UserId)];

    private ConversaResponse Resposta(ConversaDaLista c) => new(
        c.Conversa.Id,
        c.Conversa.CampanhaId is not null ? "campaign" : c.Conversa.EhGrupo ? "group" : "direct",
        c.NomeDaCampanha ?? c.Conversa.Nome,
        c.Conversa.OwnerId,
        c.Conversa.CampanhaId,
        [.. c.Membros.Select(m => new MembroDaConversaResponse(m.Pessoa.Id, m.Pessoa.Nome, m.Pessoa.Nick, Avatar(m.Pessoa), m.LidaAte))],
        c.Ultima is null ? null : Resposta(c.Ultima),
        c.NaoLidas,
        c.Conversa.EhGrupo && c.Eu.LidaAte is null,
        c.Conversa.ChaveDoPar is null || c.SaoAmigos,
        c.Conversa.AtividadeEm);

    private MensagemResponse Resposta(MensagemDaLista m) => new(
        m.Mensagem.Id,
        new UsuarioDaTaberna(m.Autor.Id, m.Autor.Nome, m.Autor.Nick, Avatar(m.Autor)),
        m.Mensagem.Tipo,
        m.Mensagem.Texto,
        m.Mensagem.ApagadaEm is not null,
        m.Mensagem.CreatedAt,
        m.Mensagem.Foto is { } foto ? new(storage.ObterUrlPublica(foto.Path), foto.Largura, foto.Altura) : null);

    private string? Avatar(PessoaDaLista pessoa) => pessoa.AvatarPath is null ? null : storage.ObterUrlPublica(pessoa.AvatarPath);
}
