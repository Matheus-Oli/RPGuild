using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

/// <summary>
/// Documentos da campanha: criar, ver, salvar (o documento inteiro; vale a última gravação), excluir e marcar o diário.
/// As regras de quem vê e quem mexe estão em <see cref="AcessoAosDocumentos"/>. Depois de gravar saem o DocumentChanged
/// e, ao publicar ou editar um documento público, os avisos nº 28 e 29.
/// </summary>
public sealed class DocumentoService(
    IDocumentoRepository documentos,
    ICampanhaRepository campanhas,
    AcessoACampanha acessos,
    ImagensDosDocumentos imagens,
    AtividadesDaCampanha atividades,
    INotificador notificador,
    EventosDosDocumentos eventos,
    IStorageService storage,
    ITransacao transacao,
    TimeProvider relogio)
{
    /// <summary>
    /// Qualquer membro cria, na raiz ou numa pasta dele; o documento nasce privado e vazio, no fim do nível.
    /// </summary>
    public async Task<Resultado<DocumentoResponse>> CriarAsync(
        Guid userId, Guid campanhaId, CriarDocumentoRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        Erro? erro = null;
        Documento? documento = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var pasta = await AcessoAosDocumentos.PastaDoDonoAsync(documentos, request.FolderId, campanhaId, userId, cancellationToken);
                if (!pasta.Sucesso)
                {
                    erro = pasta.Erro;
                    return;
                }

                await documentos.TravarArvoreAsync(campanhaId, userId, cancellationToken);
                var posicao = await documentos.ProximaPosicaoAsync(campanhaId, userId, request.FolderId, cancellationToken);
                documento = Documento.Criar(campanhaId, userId, request.FolderId, request.Titulo.Trim(), posicao, relogio.GetUtcNow());
                await documentos.AdicionarAsync(documento, cancellationToken);
                await documentos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.DocumentoAsync(
            campanhaId, userId, documento!.Id, publico: false, visivelPara: [], acesso.Valor!.OwnerId, AcoesNoDocumento.Criado, cancellationToken);
        return await RespostaAsync(documento, userId, acesso.Valor!.OwnerId, cancellationToken);
    }

    public async Task<Resultado<DocumentoResponse>> DetalheAsync(Guid userId, Guid documentoId, CancellationToken cancellationToken)
    {
        var documento = await documentos.BuscarDocumentoAsync(documentoId, cancellationToken);
        if (documento is null)
        {
            return ErrosDeDocumento.DocumentoNaoEncontrado;
        }

        var acesso = await acessos.DeMembroAsync(userId, documento.CampaignId, cancellationToken);
        if (!acesso.Sucesso || !AcessoAosDocumentos.PodeVer(documento, userId, acesso.Valor!.OwnerId))
        {
            return ErrosDeDocumento.DocumentoNaoEncontrado;
        }

        return await RespostaAsync(documento, userId, acesso.Valor!.OwnerId, cancellationToken);
    }

    /// <summary>
    /// Só o dono. Mudou de pasta, vai para o fim do nível novo. Imagem nova precisa ser um upload do dono (tipo
    /// documento); as que saíram do conteúdo são apagadas do storage depois do commit, se nenhum documento ainda usa.
    /// Ficar público pela primeira vez grava a atividade documento_publicado na mesma transação e manda o aviso nº 28;
    /// editar um público já publicado manda o nº 29 (no máximo um por hora). Ficar privado tira a marca de diário.
    /// A lista de quem vê o privado aceita só jogadores atuais da campanha (os outros ids são ignorados: alguém pode ter
    /// saído com a página aberta), e quem entra nela recebe o aviso document_shared.
    /// O request já chega validado (título, visibilidade e o conteúdo com "type":"doc" e até 1 MB).
    /// </summary>
    public async Task<Resultado<DocumentoResponse>> SalvarAsync(
        Guid userId, Guid documentoId, SalvarDocumentoRequest request, CancellationToken cancellationToken)
    {
        Erro? erro = null;
        Documento? documento = null;
        Campanha? campanha = null;
        PessoaGuardada? autor = null;
        var eraPublico = false;
        IReadOnlyCollection<Guid> viam = [];
        IReadOnlyList<Guid> entraram = [];
        var aviso = AvisoDoDocumento.Nenhum;
        IReadOnlySet<string> removidas = new HashSet<string>();
        await transacao.ExecutarAsync(
            async () =>
            {
                // A árvore é travada antes da linha do documento, na mesma ordem do mover: sem deadlock entre os dois.
                if (await documentos.ArvoreDoDocumentoAsync(documentoId, cancellationToken) is { } arvore)
                {
                    await documentos.TravarArvoreAsync(arvore.CampanhaId, arvore.DonoId, cancellationToken);
                }

                documento = await documentos.BuscarDocumentoParaAlterarAsync(documentoId, cancellationToken);
                if (documento is null)
                {
                    erro = ErrosDeDocumento.DocumentoNaoEncontrado;
                    return;
                }

                var paraAlterar = await CampanhaParaAlterarAsync(documento, userId, cancellationToken);
                if (!paraAlterar.Sucesso)
                {
                    erro = paraAlterar.Erro;
                    return;
                }

                campanha = paraAlterar.Valor!;
                var conteudo = request.Conteudo!.Value;
                if (!imagens.NovasSaoDoDono(documento.OwnerId, conteudo, documento.Conteudo))
                {
                    erro = ErrosDeDocumento.ImagemInvalida;
                    return;
                }

                if (request.FolderId != documento.FolderId)
                {
                    var pasta = await AcessoAosDocumentos.PastaDoDonoAsync(
                        documentos, request.FolderId, documento.CampaignId, userId, cancellationToken);
                    if (!pasta.Sucesso)
                    {
                        erro = pasta.Erro;
                        return;
                    }

                    var posicao = await documentos.ProximaPosicaoAsync(documento.CampaignId, userId, request.FolderId, cancellationToken);
                    documento.Mover(request.FolderId, posicao);
                }

                eraPublico = documento.EhPublico;
                var antes = imagens.Paths(documento.Conteudo);
                removidas = antes.Except(imagens.Paths(conteudo)).ToHashSet();

                // O que vem do banco é o texto do JSONB (chaves reordenadas, com espaços): a comparação é pelo valor.
                var conteudoMudou = !JsonNode.DeepEquals(JsonNode.Parse(documento.Conteudo), JsonNode.Parse(conteudo.GetRawText()));
                aviso = documento.Salvar(
                    request.Titulo.Trim(),
                    JsonSerializer.Serialize(conteudo, RegrasDeDocumento.Json),
                    conteudoMudou,
                    RegrasDeDocumento.Visibilidade(request.Visibilidade)!.Value,
                    relogio.GetUtcNow());

                viam = documento.VisivelPara;
                var jogadores = documento.EhPublico || request.VisivelPara is null
                    ? null
                    : (await campanhas.BuscarComPessoasAsync(campanha.Id, cancellationToken))?.Jogadores.Select(j => j.Pessoa.Id);
                entraram = documento.Compartilhar(jogadores?.Intersect(request.VisivelPara!) ?? viam);

                if (aviso != AvisoDoDocumento.Nenhum || entraram.Count > 0)
                {
                    autor = await documentos.PessoaAsync(documento.CampaignId, documento.OwnerId, cancellationToken);
                }

                if (aviso == AvisoDoDocumento.Publicado)
                {
                    await atividades.RegistrarAsync(
                        campanha.Id,
                        autor!,
                        TiposDeAtividade.DocumentoPublicado,
                        new { DocumentoId = documento.Id, documento.Titulo },
                        cancellationToken);
                }

                await documentos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await imagens.ApagarSemUsoAsync(removidas.ToArray(), cancellationToken);
        if (aviso != AvisoDoDocumento.Nenhum)
        {
            await AvisarMembrosAsync(documento!, campanha!, autor!, aviso, cancellationToken);
        }

        foreach (var jogador in entraram)
        {
            await notificador.NotificarAsync(
                jogador,
                new DocumentoCompartilhado(documento!.Id, documento.Titulo, campanha!.Id, campanha.Nome, autor!.Nome, autor.Nick),
                cancellationToken);
        }

        await eventos.DocumentoAsync(
            documento!.CampaignId,
            documento.OwnerId,
            documento.Id,
            publico: eraPublico || documento.EhPublico,
            visivelPara: [.. viam.Union(documento.VisivelPara)],
            campanha!.OwnerId,
            AcoesNoDocumento.Alterado,
            cancellationToken);
        return await RespostaAsync(documento, userId, campanha.OwnerId, cancellationToken);
    }

    /// <summary>
    /// Só o dono. As imagens do documento são apagadas do storage depois do commit, se nenhum outro documento usa. Se
    /// era o diário, a campanha fica sem diário.
    /// </summary>
    public async Task<Resultado<Vazio>> ExcluirAsync(Guid userId, Guid documentoId, CancellationToken cancellationToken)
    {
        var documento = await documentos.BuscarDocumentoAsync(documentoId, cancellationToken);
        if (documento is null)
        {
            return ErrosDeDocumento.DocumentoNaoEncontrado;
        }

        var paraAlterar = await CampanhaParaAlterarAsync(documento, userId, cancellationToken);
        if (!paraAlterar.Sucesso)
        {
            return paraAlterar.Erro!;
        }

        documentos.Remover(documento);
        await documentos.SalvarAlteracoesAsync(cancellationToken);

        await imagens.ApagarSemUsoAsync(imagens.Paths(documento.Conteudo).ToArray(), cancellationToken);
        await eventos.DocumentoAsync(
            documento.CampaignId,
            documento.OwnerId,
            documento.Id,
            documento.EhPublico,
            documento.VisivelPara,
            paraAlterar.Valor!.OwnerId,
            AcoesNoDocumento.Excluido,
            cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Só o mestre (jogador: 403), e só num documento público dele (400). Um diário por campanha: marcar um novo desmarca o
    /// anterior na mesma transação. Depois de gravar, o grupo recebe DocumentChanged "updated" de cada documento que mudou.
    /// </summary>
    public async Task<Resultado<DocumentoResponse>> MarcarDiarioAsync(
        Guid userId, Guid documentoId, MarcarDiarioRequest request, CancellationToken cancellationToken)
    {
        var documento = await documentos.BuscarDocumentoAsync(documentoId, cancellationToken);
        if (documento is null)
        {
            return ErrosDeDocumento.DocumentoNaoEncontrado;
        }

        var acesso = await acessos.DeMembroAsync(userId, documento.CampaignId, cancellationToken);
        if (!acesso.Sucesso || !AcessoAosDocumentos.PodeVer(documento, userId, acesso.Valor!.OwnerId))
        {
            return ErrosDeDocumento.DocumentoNaoEncontrado;
        }

        var mestreId = acesso.Valor.OwnerId;
        if (userId != mestreId)
        {
            return ErrosDeDocumento.SoOMestreMarcaODiario;
        }

        var marcado = request.Marcado!.Value;
        if (marcado && (documento.OwnerId != mestreId || !documento.EhPublico))
        {
            return ErrosDeDocumento.DiarioInvalido;
        }

        List<Documento> mudaram = [];
        try
        {
            await transacao.ExecutarAsync(
                async () =>
                {
                    // O anterior sai primeiro: o índice único é conferido a cada UPDATE.
                    if (marcado && await documentos.DiarioDaCampanhaAsync(documento.CampaignId, cancellationToken) is { } anterior
                        && anterior.Id != documento.Id)
                    {
                        anterior.MarcarComoDiario(false);
                        await documentos.SalvarAlteracoesAsync(cancellationToken);
                        mudaram.Add(anterior);
                    }

                    if (documento.Diario != marcado)
                    {
                        documento.MarcarComoDiario(marcado);
                        await documentos.SalvarAlteracoesAsync(cancellationToken);
                        mudaram.Add(documento);
                    }
                },
                cancellationToken);
        }
        catch (DiarioJaMarcadoException)
        {
            return ErrosDeDocumento.DiarioEmConflito;
        }

        foreach (var mudou in mudaram)
        {
            await eventos.DocumentoAsync(
                mudou.CampaignId, mudou.OwnerId, mudou.Id, publico: true, visivelPara: [], mestreId, AcoesNoDocumento.Alterado, cancellationToken);
        }

        return await RespostaAsync(documento, userId, mestreId, cancellationToken);
    }

    // Nº 28 ou 29 para todos os membros, menos o autor.
    private async Task AvisarMembrosAsync(
        Documento documento, Campanha campanha, PessoaGuardada autor, AvisoDoDocumento tipo, CancellationToken cancellationToken)
    {
        var guardada = await campanhas.BuscarComPessoasAsync(campanha.Id, cancellationToken);
        if (guardada is null)
        {
            return;
        }

        Aviso aviso = tipo == AvisoDoDocumento.Publicado
            ? new DocumentoPublicado(documento.Id, documento.Titulo, campanha.Id, campanha.Nome, autor.Nome, autor.Nick)
            : new DocumentoEditado(documento.Id, documento.Titulo, campanha.Id, campanha.Nome, autor.Nome, autor.Nick);
        var membros = guardada.Jogadores.Select(j => j.Pessoa.Id).Prepend(guardada.Mestre.Id).Where(id => id != autor.Id);
        foreach (var membro in membros)
        {
            await notificador.NotificarAsync(membro, aviso, cancellationToken);
        }
    }

    // A campanha (com o mestre) se quem pede é o dono; senão, o erro de quem vê (403) ou de quem não vê (404).
    private async Task<Resultado<Campanha>> CampanhaParaAlterarAsync(Documento documento, Guid userId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, documento.CampaignId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return ErrosDeDocumento.DocumentoNaoEncontrado;
        }

        if (AcessoAosDocumentos.ErroDeAlteracao(documento, userId, acesso.Valor!.OwnerId) is { } erro)
        {
            return erro;
        }

        return acesso.Valor;
    }

    private async Task<DocumentoResponse> RespostaAsync(Documento documento, Guid userId, Guid mestreId, CancellationToken cancellationToken)
    {
        var ehDono = documento.OwnerId == userId;
        var caminho = ehDono ? await CaminhoAsync(documento.FolderId, cancellationToken) : null;
        var dono = await documentos.PessoaAsync(documento.CampaignId, documento.OwnerId, cancellationToken);
        using var conteudo = JsonDocument.Parse(documento.Conteudo);
        return new DocumentoResponse(
            documento.Id,
            documento.CampaignId,
            documento.Titulo,
            conteudo.RootElement.Clone(),
            documento.Visibilidade.Texto(),
            documento.Diario,
            caminho?.LastOrDefault(),
            caminho,
            new PessoaDaCampanhaResponse(dono.Id, dono.Nome, dono.Nick, dono.AvatarPath is null ? null : storage.ObterUrlPublica(dono.AvatarPath)),
            ehDono || userId == mestreId ? documento.VisivelPara : null,
            PodeEditar: ehDono,
            documento.CreatedAt,
            documento.UpdatedAt);
    }

    // Da raiz até a pasta do documento (no máximo dois níveis).
    private async Task<IReadOnlyList<PastaResumoResponse>> CaminhoAsync(Guid? pastaId, CancellationToken cancellationToken)
    {
        var caminho = new List<PastaResumoResponse>();
        while (pastaId is not null && await documentos.BuscarPastaAsync(pastaId.Value, cancellationToken) is { } pasta)
        {
            caminho.Insert(0, new PastaResumoResponse(pasta.Id, pasta.Nome));
            pastaId = pasta.ParentId;
        }

        return caminho;
    }
}
