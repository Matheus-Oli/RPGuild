using RPGuild.Application.Campanhas;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

public interface IDocumentoRepository
{
    Task AdicionarAsync(Pasta pasta, CancellationToken cancellationToken);

    Task AdicionarAsync(Documento documento, CancellationToken cancellationToken);

    /// <summary>
    /// A pasta rastreada (pode ser alterada e salva).
    /// </summary>
    Task<Pasta?> BuscarPastaAsync(Guid pastaId, CancellationToken cancellationToken);

    /// <summary>
    /// O documento rastreado (pode ser alterado e salvo).
    /// </summary>
    Task<Documento?> BuscarDocumentoAsync(Guid documentoId, CancellationToken cancellationToken);

    /// <summary>
    /// Como <see cref="BuscarDocumentoAsync"/>, mas trava a linha até o fim da transação (SELECT ... FOR UPDATE): dois PUT
    /// ao mesmo tempo gravam um depois do outro, e cada um compara as imagens com a versão que de fato substitui.
    /// </summary>
    Task<Documento?> BuscarDocumentoParaAlterarAsync(Guid documentoId, CancellationToken cancellationToken);

    /// <summary>
    /// A campanha e o dono do documento, sem rastrear (para travar a árvore antes da linha).
    /// </summary>
    Task<(Guid CampanhaId, Guid DonoId)?> ArvoreDoDocumentoAsync(Guid documentoId, CancellationToken cancellationToken);

    Task<PessoaGuardada> PessoaAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Trava a árvore do dono na campanha até o fim da transação (advisory lock): criar e mover itens calculam e
    /// renumeram as posições um depois do outro. Só dentro de uma transação.
    /// </summary>
    Task TravarArvoreAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken);

    /// <summary>
    /// A posição depois do último item (pasta ou documento) do nível; 0 num nível vazio.
    /// </summary>
    Task<int> ProximaPosicaoAsync(Guid campanhaId, Guid donoId, Guid? pastaId, CancellationToken cancellationToken);

    /// <summary>
    /// Pastas e documentos do nível, na ordem guardada (posição; no empate, o mais antigo primeiro).
    /// </summary>
    Task<IReadOnlyList<ItemDoNivel>> ItensDoNivelAsync(Guid campanhaId, Guid donoId, Guid? pastaId, CancellationToken cancellationToken);

    /// <summary>
    /// Grava a posição de cada item como o índice dele na lista (0, 1, 2...).
    /// </summary>
    Task RenumerarAsync(IReadOnlyList<ItemDoNivel> itens, CancellationToken cancellationToken);

    Task<bool> TemSubpastasAsync(Guid pastaId, CancellationToken cancellationToken);

    Task<IReadOnlyList<Pasta>> PastasDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken);

    /// <summary>
    /// Documentos da campanha destes donos (só os públicos, se pedido), sem o conteúdo.
    /// </summary>
    Task<IReadOnlyList<DocumentoNaLista>> DocumentosDosDonosAsync(
        Guid campanhaId, IReadOnlyCollection<Guid> donoIds, bool soPublicos, CancellationToken cancellationToken);

    /// <summary>
    /// O conteúdo dos documentos da pasta e das subpastas dela.
    /// </summary>
    Task<IReadOnlyList<string>> ConteudosDaPastaAsync(Guid pastaId, CancellationToken cancellationToken);

    /// <summary>
    /// Quais destes paths do storage ainda aparecem no conteúdo de algum documento.
    /// </summary>
    Task<IReadOnlyCollection<string>> PathsEmUsoAsync(IReadOnlyCollection<string> paths, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga a pasta; subpastas e documentos vão junto (cascade no banco).
    /// </summary>
    void Remover(Pasta pasta);

    void Remover(Documento documento);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
