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

    Task<PessoaGuardada> PessoaAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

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
    /// Documentos da campanha destes donos, sem o conteúdo. Com <paramref name="vistosPor"/>, só os que esse jogador vê:
    /// os públicos e os privados compartilhados com ele.
    /// </summary>
    Task<IReadOnlyList<DocumentoNaLista>> DocumentosDosDonosAsync(
        Guid campanhaId, IReadOnlyCollection<Guid> donoIds, Guid? vistosPor, CancellationToken cancellationToken);

    /// <summary>
    /// Os documentos da pasta e das subpastas dela (o que a exclusão da pasta leva junto).
    /// </summary>
    Task<IReadOnlyList<DocumentoApagado>> DocumentosDaPastaAsync(Guid pastaId, CancellationToken cancellationToken);

    /// <summary>
    /// Os documentos do dono na campanha, rastreados (podem ser alterados e salvos).
    /// </summary>
    Task<IReadOnlyList<Documento>> DocumentosDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken);

    /// <summary>
    /// Tira o jogador das listas de quem vê os documentos privados da campanha (direto no banco): se ele voltar um dia,
    /// não volta a ver o que foi compartilhado antes.
    /// </summary>
    Task PararDeCompartilharComAsync(Guid campanhaId, Guid jogadorId, CancellationToken cancellationToken);

    Task<int> ContarDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken);

    /// <summary>
    /// O diário da campanha, rastreado, ou null.
    /// </summary>
    Task<Documento?> DiarioDaCampanhaAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga as pastas do dono na campanha (direto no banco). Os documentos que ainda estiverem nelas vão junto.
    /// </summary>
    Task RemoverPastasDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga os documentos e as pastas do dono na campanha (direto no banco).
    /// </summary>
    Task RemoverTudoDoDonoAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken);

    /// <summary>
    /// Quais destes paths do storage ainda aparecem no conteúdo de algum documento.
    /// </summary>
    Task<IReadOnlyCollection<string>> PathsEmUsoAsync(IReadOnlyCollection<string> paths, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga a pasta; subpastas e documentos vão junto (cascade no banco).
    /// </summary>
    void Remover(Pasta pasta);

    void Remover(Documento documento);

    /// <summary>
    /// Dois diários na mesma campanha ao mesmo tempo viram <see cref="DiarioJaMarcadoException"/>.
    /// </summary>
    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}

/// <summary>
/// Outro documento da campanha foi marcado como diário ao mesmo tempo (índice único parcial).
/// </summary>
public sealed class DiarioJaMarcadoException(Exception inner)
    : Exception("Já existe um diário nesta campanha.", inner);
