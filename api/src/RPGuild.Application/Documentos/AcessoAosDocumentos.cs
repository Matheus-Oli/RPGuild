using RPGuild.Application.Comum;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

/// <summary>
/// Quem vê e quem mexe. Só o dono cria, edita, move e exclui. O mestre vê tudo (inclusive o privado e as pastas dos
/// jogadores), mas não altera (403); o jogador vê os próprios, os documentos públicos dos outros e os
/// privados que o dono compartilhou com ele (403 se tentar alterar). Para qualquer outro caso, o item "não existe" (404). Quem pede já foi conferido como membro da campanha.
/// </summary>
internal static class AcessoAosDocumentos
{
    public static bool PodeVer(Documento documento, Guid userId, Guid mestreId) =>
        documento.OwnerId == userId || userId == mestreId || documento.EhPublico || documento.VisivelPara.Contains(userId);

    public static Erro? ErroDeAlteracao(Documento documento, Guid userId, Guid mestreId) =>
        documento.OwnerId == userId ? null
        : PodeVer(documento, userId, mestreId) ? ErrosDeDocumento.SoODono
        : ErrosDeDocumento.DocumentoNaoEncontrado;

    public static Erro? ErroDeAlteracao(Pasta pasta, Guid userId, Guid mestreId) =>
        pasta.OwnerId == userId ? null
        : userId == mestreId ? ErrosDeDocumento.SoODono
        : ErrosDeDocumento.PastaNaoEncontrada;

    /// <summary>
    /// A pasta onde um item do usuário vai ficar: null (raiz) ou uma pasta dele na mesma campanha.
    /// </summary>
    public static async Task<Resultado<Pasta?>> PastaDoDonoAsync(
        IDocumentoRepository documentos, Guid? pastaId, Guid campanhaId, Guid donoId, CancellationToken cancellationToken)
    {
        if (pastaId is null)
        {
            return (Pasta?)null;
        }

        var pasta = await documentos.BuscarPastaAsync(pastaId.Value, cancellationToken);
        return pasta is not null && pasta.CampaignId == campanhaId && pasta.OwnerId == donoId ? pasta : ErrosDeDocumento.PastaInvalida;
    }
}
