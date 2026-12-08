using RPGuild.Application.Campanhas;

namespace RPGuild.Application.Mapas;

/// <summary>
/// Quem mexe em qual alfinete. O jogador coloca, move e remove os das fichas dele; o mestre coloca os das fichas dele
/// (NPCs) e move e remove qualquer um já colocado.
/// </summary>
public static class RegrasDoMapa
{
    public const int ImagemPathTamanhoMaximo = RegrasDeCampanha.ImagemPathTamanhoMaximo;

    /// <summary>
    /// Colocar (a ficha ainda não tem alfinete) ou mover (já tem).
    /// </summary>
    public static bool PodeColocarOuMover(Guid userId, Guid mestreId, Guid donoDaFicha, bool jaColocado) =>
        userId == donoDaFicha || (userId == mestreId && jaColocado);

    public static bool PodeRemover(Guid userId, Guid mestreId, Guid donoDaFicha) =>
        userId == donoDaFicha || userId == mestreId;

    /// <summary>
    /// O "canMove" do alfinete já colocado.
    /// </summary>
    public static bool PodeMover(Guid userId, Guid mestreId, Guid donoDaFicha) =>
        PodeColocarOuMover(userId, mestreId, donoDaFicha, jaColocado: true);
}
