using System.Text.Json;
using System.Text.Json.Serialization;
using RPGuild.Application.Campanhas;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

/// <param name="ParentId">Pasta da raiz onde a nova fica; null = raiz.</param>
public sealed record CriarPastaRequest(string Nome, Guid? ParentId);

public sealed record RenomearPastaRequest(string Nome);

/// <param name="FolderId">Pasta onde o documento nasce; null = raiz.</param>
public sealed record CriarDocumentoRequest(string Titulo, Guid? FolderId);

/// <summary>
/// O documento inteiro; vale a última gravação.
/// </summary>
/// <param name="Conteudo">O JSON do TipTap ({"type":"doc",...}), até 1 MB. Imagens são nós "image" com attrs.src = URL
/// pública de um upload do tipo "document".</param>
/// <param name="Visibilidade">"private" ou "public".</param>
/// <param name="FolderId">null = raiz. Mudou de pasta, vai para o fim dela.</param>
/// <param name="VisivelPara">Os jogadores que também veem o documento privado; [] = só o dono e o mestre; null = fica como
/// está. Quem não é jogador da campanha é ignorado, e num documento público a lista fica vazia.</param>
public sealed record SalvarDocumentoRequest(
    string Titulo, JsonElement? Conteudo, string Visibilidade, Guid? FolderId, IReadOnlyList<Guid>? VisivelPara = null);

/// <param name="Marcado">true marca como diário da campanha (desmarcando o anterior); false desmarca.</param>
public sealed record MarcarDiarioRequest(bool? Marcado);

/// <param name="Tipo">"folder" ou "document".</param>
public sealed record ItemDaArvoreRequest(string Tipo, Guid Id);

/// <param name="Destino">Pasta para onde o item vai; null = raiz.</param>
/// <param name="AntesDe">Item do destino que fica logo depois; null = fim.</param>
public sealed record MoverItemRequest(ItemDaArvoreRequest Item, Guid? Destino, ItemDaArvoreRequest? AntesDe);

public sealed record PastaResponse(Guid Id, string Nome, Guid? ParentId);

public sealed record PastaResumoResponse(Guid Id, string Nome);

/// <param name="Diario">Se é o diário da campanha.</param>
/// <param name="Pasta">A pasta onde o documento está. Só para o dono (para os outros, null).</param>
/// <param name="Caminho">As pastas da raiz até a do documento ([] na raiz). Só para o dono (para os outros, null).</param>
/// <param name="VisivelPara">Os jogadores que também veem o documento privado. Só para o dono e o mestre (para os outros,
/// null).</param>
/// <param name="PodeEditar">Só o dono edita, move e exclui.</param>
public sealed record DocumentoResponse(
    Guid Id,
    Guid CampanhaId,
    string Titulo,
    JsonElement Conteudo,
    string Visibilidade,
    [property: JsonPropertyName("isJournal")] bool Diario,
    PastaResumoResponse? Pasta,
    IReadOnlyList<PastaResumoResponse>? Caminho,
    PessoaDaCampanhaResponse Dono,
    IReadOnlyList<Guid>? VisivelPara,
    bool PodeEditar,
    DateTimeOffset CriadoEm,
    DateTimeOffset AtualizadoEm);

[JsonPolymorphic(TypeDiscriminatorPropertyName = "type")]
[JsonDerivedType(typeof(PastaNaArvoreResponse), RegrasDeDocumento.TipoPasta)]
[JsonDerivedType(typeof(DocumentoNaArvoreResponse), RegrasDeDocumento.TipoDocumento)]
public abstract record NoDaArvoreResponse(Guid Id);

public sealed record PastaNaArvoreResponse(Guid Id, string Nome, IReadOnlyList<NoDaArvoreResponse> Itens) : NoDaArvoreResponse(Id);

/// <param name="Compartilhado">Privado, mas com jogadores escolhidos pelo dono.</param>
public sealed record DocumentoNaArvoreResponse(Guid Id, string Titulo, string Visibilidade, bool Compartilhado, DateTimeOffset AtualizadoEm)
    : NoDaArvoreResponse(Id);

/// <param name="Papel">"gm" ou "player".</param>
public sealed record DonoDosDocumentosResponse(Guid UserId, string Nome, string Nick, string? AvatarUrl, string Papel);

/// <param name="Documentos">Do mais recente para o mais antigo, sem pastas.</param>
public sealed record DocumentosDeOutroResponse(DonoDosDocumentosResponse Dono, IReadOnlyList<NoDaArvoreResponse> Documentos);

/// <param name="Meus">A árvore de quem pede, na ordem manual.</param>
/// <param name="Outros">Mestre: os documentos dos jogadores. Jogador: os públicos dos outros e os
/// privados compartilhados com ele. Mestre primeiro, depois os
/// jogadores na ordem em que entraram; quem não tem documento não aparece.</param>
public sealed record ArvoreDeDocumentosResponse(IReadOnlyList<NoDaArvoreResponse> Meus, IReadOnlyList<DocumentosDeOutroResponse> Outros);

/// <summary>
/// Um documento na árvore ou na lista, sem o conteúdo.
/// </summary>
public sealed record DocumentoNaLista(
    Guid Id, Guid OwnerId, Guid? FolderId, string Titulo, VisibilidadeDoDocumento Visibilidade, bool Compartilhado, int Posicao,
    DateTimeOffset CriadoEm, DateTimeOffset AtualizadoEm);

/// <summary>
/// Um documento que uma exclusão leva junto: para os eventos e as imagens.
/// </summary>
public sealed record DocumentoApagado(Guid Id, Guid OwnerId, bool Publico, IReadOnlyList<Guid> VisivelPara, string Conteudo);

/// <summary>
/// Uma pasta ou um documento de um nível da árvore, na ordem guardada.
/// </summary>
public sealed record ItemDoNivel(string Tipo, Guid Id);
