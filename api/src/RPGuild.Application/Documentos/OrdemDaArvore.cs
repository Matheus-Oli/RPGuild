using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

/// <summary>
/// A ordem manual da árvore de um usuário: em cada nível, pastas e documentos pela posição (no empate, o mais antigo
/// primeiro).
/// </summary>
public static class OrdemDaArvore
{
    /// <summary>
    /// Os documentos como aparecem na árvore, de cima para baixo, entrando em cada pasta no lugar dela.
    /// </summary>
    public static IReadOnlyList<Documento> DeCimaParaBaixo(IReadOnlyList<Pasta> pastas, IReadOnlyList<Documento> documentos)
    {
        var ordem = new List<Documento>();
        Percorrer(null, pastas, documentos, ordem);
        return ordem;
    }

    private static void Percorrer(Guid? pastaId, IReadOnlyList<Pasta> pastas, IReadOnlyList<Documento> documentos, List<Documento> ordem)
    {
        var nivel = pastas
            .Where(p => p.ParentId == pastaId)
            .Select(p => (p.Posicao, p.CreatedAt, p.Id, Pasta: (Pasta?)p, Documento: (Documento?)null))
            .Concat(documentos.Where(d => d.FolderId == pastaId).Select(d => (d.Posicao, d.CreatedAt, d.Id, Pasta: (Pasta?)null, Documento: (Documento?)d)))
            .OrderBy(i => i.Posicao)
            .ThenBy(i => i.CreatedAt)
            .ThenBy(i => i.Id);
        foreach (var item in nivel)
        {
            if (item.Documento is { } documento)
            {
                ordem.Add(documento);
            }
            else
            {
                Percorrer(item.Pasta!.Id, pastas, documentos, ordem);
            }
        }
    }
}
