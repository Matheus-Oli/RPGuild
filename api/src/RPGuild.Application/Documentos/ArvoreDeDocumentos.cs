using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

/// <summary>
/// A árvore de documentos da campanha e a ordem manual. Pastas e documentos do mesmo nível (mesmo dono e mesma
/// pasta-mãe) dividem uma única sequência de posições.
/// </summary>
public sealed class ArvoreDeDocumentos(
    IDocumentoRepository documentos,
    ICampanhaRepository campanhas,
    AcessoACampanha acessos,
    IStorageService storage,
    EventosDosDocumentos eventos,
    ITransacao transacao,
    TimeProvider relogio)
{
    /// <summary>
    /// "Meus": a árvore de quem pede. "Outros": para o mestre, os documentos dos jogadores (privados e públicos); para o
    /// jogador, os públicos dos outros (mestre e jogadores) e os privados compartilhados com ele. Sem as pastas dos outros.
    /// </summary>
    public async Task<Resultado<ArvoreDeDocumentosResponse>> ArvoreAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken)
            ?? throw new InvalidOperationException($"A campanha {campanhaId} sumiu logo depois de conferida.");
        var ehMestre = campanha.Mestre.Id == userId;

        var pastas = await documentos.PastasDoDonoAsync(campanhaId, userId, cancellationToken);
        var meus = await documentos.DocumentosDosDonosAsync(campanhaId, [userId], vistosPor: null, cancellationToken);

        // Mestre primeiro, depois os jogadores na ordem em que entraram.
        var donos = (ehMestre ? [] : new[] { (Pessoa: campanha.Mestre, Papel: PapeisNaCampanha.Mestre) })
            .Concat(campanha.Jogadores.Select(j => (j.Pessoa, Papel: PapeisNaCampanha.Jogador)))
            .Where(d => d.Pessoa.Id != userId)
            .ToList();
        var deOutros = (await documentos.DocumentosDosDonosAsync(
                campanhaId, [.. donos.Select(d => d.Pessoa.Id)], vistosPor: ehMestre ? null : userId, cancellationToken))
            .ToLookup(d => d.OwnerId);

        var outros = donos
            .Where(d => deOutros[d.Pessoa.Id].Any())
            .Select(d => new DocumentosDeOutroResponse(
                new DonoDosDocumentosResponse(d.Pessoa.Id, d.Pessoa.Nome, d.Pessoa.Nick, Url(d.Pessoa.AvatarPath), d.Papel),
                [.. deOutros[d.Pessoa.Id].OrderByDescending(doc => doc.AtualizadoEm).ThenBy(doc => doc.Id).Select(No)]))
            .ToList();

        return new ArvoreDeDocumentosResponse(Nivel(null, pastas, meus), outros);
    }

    /// <summary>
    /// Só itens do próprio usuário. O item vai para o destino (pasta dele, ou a raiz) antes de <c>antesDe</c>, ou para o
    /// fim; o nível de destino é renumerado (0, 1, 2...). Pasta só vai para a raiz ou para uma pasta da raiz, e só se não
    /// tiver subpastas quando sai da raiz (no máximo dois níveis). Depois de gravar, sai o DocumentChanged "moved".
    /// </summary>
    public async Task<Resultado<Vazio>> MoverAsync(Guid userId, Guid campanhaId, MoverItemRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        Resultado<object> movido = ErrosDeDocumento.DocumentoNaoEncontrado;
        await transacao.ExecutarAsync(
            async () =>
            {
                await documentos.TravarArvoreAsync(campanhaId, userId, cancellationToken);
                movido = await MoverNaArvoreAsync(userId, campanhaId, mestreId, request, cancellationToken);
            },
            cancellationToken);

        switch (movido.Valor)
        {
            case Pasta pasta:
                await eventos.PastaAsync(pasta, mestreId, AcoesNoDocumento.Movido, cancellationToken);
                break;
            case Documento documento:
                await eventos.DocumentoAsync(
                    campanhaId, documento.OwnerId, documento.Id, documento.EhPublico, documento.VisivelPara, mestreId, AcoesNoDocumento.Movido, cancellationToken);
                break;
            default:
                return movido.Erro!;
        }

        return Vazio.Valor;
    }

    // O item movido (a pasta ou o documento), ou o erro.
    private async Task<Resultado<object>> MoverNaArvoreAsync(
        Guid userId, Guid campanhaId, Guid mestreId, MoverItemRequest request, CancellationToken cancellationToken)
    {
        var ehPasta = request.Item.Tipo == RegrasDeDocumento.TipoPasta;
        Pasta? pasta = null;
        Documento? documento = null;
        if (ehPasta)
        {
            pasta = await documentos.BuscarPastaAsync(request.Item.Id, cancellationToken);
            if (pasta is null || pasta.CampaignId != campanhaId)
            {
                return ErrosDeDocumento.PastaNaoEncontrada;
            }

            if (AcessoAosDocumentos.ErroDeAlteracao(pasta, userId, mestreId) is { } erro)
            {
                return erro;
            }
        }
        else
        {
            documento = await documentos.BuscarDocumentoAsync(request.Item.Id, cancellationToken);
            if (documento is null || documento.CampaignId != campanhaId)
            {
                return ErrosDeDocumento.DocumentoNaoEncontrado;
            }

            if (AcessoAosDocumentos.ErroDeAlteracao(documento, userId, mestreId) is { } erro)
            {
                return erro;
            }
        }

        var destino = await AcessoAosDocumentos.PastaDoDonoAsync(documentos, request.Destino, campanhaId, userId, cancellationToken);
        if (!destino.Sucesso)
        {
            return destino.Erro!;
        }

        if (pasta is not null && destino.Valor is { } mae)
        {
            if (mae.Id == pasta.Id || mae.ParentId == pasta.Id)
            {
                return ErrosDeDocumento.PastaDentroDelaMesma;
            }

            if (mae.ParentId is not null || await documentos.TemSubpastasAsync(pasta.Id, cancellationToken))
            {
                return ErrosDeDocumento.NiveisDePastas;
            }
        }

        var item = new ItemDoNivel(request.Item.Tipo, request.Item.Id);
        var nivel = (await documentos.ItensDoNivelAsync(campanhaId, userId, request.Destino, cancellationToken))
            .Where(i => i != item)
            .ToList();
        var indice = nivel.Count;
        if (request.AntesDe is { } antesDe)
        {
            indice = nivel.IndexOf(new ItemDoNivel(antesDe.Tipo, antesDe.Id));
            if (indice < 0)
            {
                return ErrosDeDocumento.AntesDeInvalido;
            }
        }

        nivel.Insert(indice, item);
        pasta?.Mover(request.Destino, indice, relogio.GetUtcNow());
        documento?.Mover(request.Destino, indice);
        await documentos.SalvarAlteracoesAsync(cancellationToken);
        await documentos.RenumerarAsync(nivel, cancellationToken);
        return pasta is not null ? pasta : documento!;
    }

    // Pastas e documentos do nível, na ordem manual; as pastas com os itens delas.
    private static List<NoDaArvoreResponse> Nivel(Guid? pastaId, IReadOnlyList<Pasta> pastas, IReadOnlyList<DocumentoNaLista> docs) =>
    [
        .. pastas
            .Where(p => p.ParentId == pastaId)
            .Select(p => (p.Posicao, CriadoEm: p.CreatedAt, p.Id, No: (NoDaArvoreResponse)new PastaNaArvoreResponse(p.Id, p.Nome, Nivel(p.Id, pastas, docs))))
            .Concat(docs.Where(d => d.FolderId == pastaId).Select(d => (d.Posicao, d.CriadoEm, d.Id, No: No(d))))
            .OrderBy(i => i.Posicao)
            .ThenBy(i => i.CriadoEm)
            .ThenBy(i => i.Id)
            .Select(i => i.No),
    ];

    private static NoDaArvoreResponse No(DocumentoNaLista documento) =>
        new DocumentoNaArvoreResponse(documento.Id, documento.Titulo, documento.Visibilidade.Texto(), documento.Compartilhado, documento.AtualizadoEm);

    private string? Url(string? path) => path is null ? null : storage.ObterUrlPublica(path);
}
