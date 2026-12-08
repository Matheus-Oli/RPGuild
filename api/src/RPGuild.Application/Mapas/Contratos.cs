using RPGuild.Application.Campanhas;
using RPGuild.Domain.Mapas;

namespace RPGuild.Application.Mapas;

/// <param name="Ligado">Desligado, a seção some para todos (a imagem e os alfinetes ficam guardados).</param>
/// <param name="ImagemPath">Path devolvido pelo POST /api/uploads/sign (tipo "map"), na pasta do mestre. Trocar a
/// imagem (inclusive por null) apaga todos os alfinetes e a imagem antiga.</param>
public sealed record MudarMapaRequest(bool? Ligado, string? ImagemPath);

/// <param name="X">De 0 (esquerda) a 1 (direita) da imagem.</param>
/// <param name="Y">De 0 (topo) a 1 (base) da imagem.</param>
public sealed record ColocarAlfineteRequest(double? X, double? Y);

/// <summary>
/// O dono da ficha no alfinete. Nunca leva e-mail.
/// </summary>
/// <param name="CorDoDado">A cor dos dados do dono (a borda do alfinete), ou null se ele não escolheu.</param>
public sealed record DonoDoAlfineteResponse(Guid UserId, string Nome, string Nick, string? CorDoDado);

/// <param name="Npc">Se o dono da ficha é o mestre da campanha.</param>
/// <param name="PodeMover">O dono da ficha ou o mestre (move e remove).</param>
public sealed record AlfineteResponse(
    Guid Id,
    Guid FichaId,
    string FichaNome,
    string? RetratoUrl,
    DonoDoAlfineteResponse Dono,
    bool Npc,
    double X,
    double Y,
    bool PodeMover);

/// <summary>
/// Sem mapa criado ainda: desligado, sem imagem e sem alfinetes.
/// </summary>
public sealed record MapaResponse(bool Ligado, string? ImagemUrl, IReadOnlyList<AlfineteResponse> Alfinetes);

/// <summary>
/// Um alfinete com a ficha e o dono, como estão guardados.
/// </summary>
public sealed record AlfineteGuardado(AlfineteNoMapa Alfinete, string FichaNome, string? RetratoPath, PessoaGuardada Dono);

/// <summary>
/// A ficha que vai receber o alfinete: o dono e o alfinete dela, se já tem.
/// </summary>
public sealed record FichaNoMapa(Guid Id, Guid DonoId, AlfineteNoMapa? Alfinete);
