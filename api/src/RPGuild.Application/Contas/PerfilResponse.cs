namespace RPGuild.Application.Contas;

/// <param name="AvatarUrl">URL pública do avatar no storage, ou null sem avatar.</param>
/// <param name="TemSenha">false para a conta só do Google: o Perfil mostra "Definir senha".</param>
/// <param name="TemGoogle">Se há uma conta Google ligada.</param>
/// <param name="EhAdministrador">Só para o front mostrar a Administração: quem libera as rotas é o servidor.</param>
public sealed record PerfilResponse(
    Guid Id,
    string Nome,
    string Nick,
    string Email,
    string? AvatarPath,
    string? AvatarUrl,
    PreferenciasResponse Preferencias,
    bool TemSenha,
    bool TemGoogle,
    DateTimeOffset NoRpguildDesde,
    string? Bio,
    string? CostumaJogarComo,
    IReadOnlyList<string> SistemasFavoritos,
    bool EhAdministrador);
