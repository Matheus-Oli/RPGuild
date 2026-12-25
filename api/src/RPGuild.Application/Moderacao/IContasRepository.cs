using RPGuild.Application.Contas;

namespace RPGuild.Application.Moderacao;

/// <param name="Bloqueio">Só o que vale agora.</param>
public sealed record ContaGuardada(
    Guid Id,
    string Nome,
    string Nick,
    string Email,
    string? AvatarPath,
    DateTimeOffset CriadaEm,
    DateTimeOffset? VistaEm,
    bool EhAdministrador,
    int ComoMestre,
    int Jogadores,
    BloqueioDaConta? Bloqueio);

public interface IContasRepository
{
    /// <summary>
    /// As contas, da mais nova à mais antiga.
    /// </summary>
    /// <param name="busca">Parte do nome, do nick ou do e-mail, sem ligar para acento; null = todas.</param>
    Task<IReadOnlyList<ContaGuardada>> ListarAsync(
        string? busca, bool soBloqueadas, DateTimeOffset agora, int pular, int limite, CancellationToken cancellationToken);

    /// <summary>
    /// Os bloqueios que valem agora: a conta e o fim (null = banida).
    /// </summary>
    Task<IReadOnlyDictionary<Guid, DateTimeOffset?>> BloqueadasAsync(DateTimeOffset agora, CancellationToken cancellationToken);

    /// <param name="bloqueio">Null: desfaz.</param>
    Task GravarBloqueioAsync(Guid userId, BloqueioDaConta? bloqueio, CancellationToken cancellationToken);
}
