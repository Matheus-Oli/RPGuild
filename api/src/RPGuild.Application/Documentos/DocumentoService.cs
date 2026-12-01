using System.Text.Json;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

/// <summary>
/// Documentos da campanha: criar, ver, salvar (o documento inteiro; vale a última gravação) e excluir. As regras de quem
/// vê e quem mexe estão em <see cref="AcessoAosDocumentos"/>.
/// </summary>
public sealed class DocumentoService(
    IDocumentoRepository documentos,
    AcessoACampanha acessos,
    ImagensDosDocumentos imagens,
    IStorageService storage,
    ITransacao transacao,
    TimeProvider relogio)
{
    // TODO(documentos): avisos 28 e 29, atividade recente e DocumentChanged (D2).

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

        return await RespostaAsync(documento!, userId, cancellationToken);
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

        return await RespostaAsync(documento, userId, cancellationToken);
    }

    /// <summary>
    /// Só o dono. Mudou de pasta, vai para o fim do nível novo. Imagem nova precisa ser um upload do dono (tipo
    /// documento); as que saíram do conteúdo são apagadas do storage depois do commit, se nenhum documento ainda usa.
    /// O request já chega validado (título, visibilidade e o conteúdo com "type":"doc" e até 1 MB).
    /// </summary>
    public async Task<Resultado<DocumentoResponse>> SalvarAsync(
        Guid userId, Guid documentoId, SalvarDocumentoRequest request, CancellationToken cancellationToken)
    {
        Erro? erro = null;
        Documento? documento = null;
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
                erro = documento is null ? ErrosDeDocumento.DocumentoNaoEncontrado : await ErroDeAlteracaoAsync(documento, userId, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                var conteudo = request.Conteudo!.Value;
                if (!imagens.NovasSaoDoDono(documento!.OwnerId, conteudo, documento.Conteudo))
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

                var antes = imagens.Paths(documento.Conteudo);
                removidas = antes.Except(imagens.Paths(conteudo)).ToHashSet();
                documento.Salvar(
                    request.Titulo.Trim(),
                    JsonSerializer.Serialize(conteudo, RegrasDeDocumento.Json),
                    RegrasDeDocumento.Visibilidade(request.Visibilidade)!.Value,
                    relogio.GetUtcNow());
                await documentos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await imagens.ApagarSemUsoAsync(removidas.ToArray(), cancellationToken);
        return await RespostaAsync(documento!, userId, cancellationToken);
    }

    /// <summary>
    /// Só o dono. As imagens do documento são apagadas do storage depois do commit, se nenhum outro documento usa.
    /// </summary>
    public async Task<Resultado<Vazio>> ExcluirAsync(Guid userId, Guid documentoId, CancellationToken cancellationToken)
    {
        var documento = await documentos.BuscarDocumentoAsync(documentoId, cancellationToken);
        if (documento is null)
        {
            return ErrosDeDocumento.DocumentoNaoEncontrado;
        }

        if (await ErroDeAlteracaoAsync(documento, userId, cancellationToken) is { } erro)
        {
            return erro;
        }

        documentos.Remover(documento);
        await documentos.SalvarAlteracoesAsync(cancellationToken);

        await imagens.ApagarSemUsoAsync(imagens.Paths(documento.Conteudo).ToArray(), cancellationToken);
        return Vazio.Valor;
    }

    private async Task<Erro?> ErroDeAlteracaoAsync(Documento documento, Guid userId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, documento.CampaignId, cancellationToken);
        return acesso.Sucesso
            ? AcessoAosDocumentos.ErroDeAlteracao(documento, userId, acesso.Valor!.OwnerId)
            : ErrosDeDocumento.DocumentoNaoEncontrado;
    }

    private async Task<DocumentoResponse> RespostaAsync(Documento documento, Guid userId, CancellationToken cancellationToken)
    {
        var ehDono = documento.OwnerId == userId;
        var caminho = ehDono ? await CaminhoAsync(documento.FolderId, cancellationToken) : null;
        var dono = await documentos.PessoaAsync(documento.OwnerId, cancellationToken);
        using var conteudo = JsonDocument.Parse(documento.Conteudo);
        return new DocumentoResponse(
            documento.Id,
            documento.CampaignId,
            documento.Titulo,
            conteudo.RootElement.Clone(),
            documento.Visibilidade.Texto(),
            caminho?.LastOrDefault(),
            caminho,
            new PessoaDaCampanhaResponse(dono.Id, dono.Nome, dono.Nick, dono.AvatarPath is null ? null : storage.ObterUrlPublica(dono.AvatarPath)),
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
