namespace RPGuild.Application.Taberna;

/// <summary>
/// O que a Taberna precisa de Campanhas para a lista de amigos.
/// </summary>
public interface ICampanhasEmComum
{
    /// <summary>
    /// Para cada amigo, em quantas campanhas os dois participam (como mestre ou jogador). Amigo sem nenhuma fica de fora.
    /// </summary>
    /// <summary>
    /// As campanhas em que os dois participam (como mestre ou jogador), em ordem alfabética.
    /// </summary>
    Task<IReadOnlyList<CampanhaEmComumResponse>> ListarAsync(Guid userId, Guid outro, CancellationToken cancellationToken);

    Task<IReadOnlyDictionary<Guid, int>> ContarAsync(Guid userId, IReadOnlyCollection<Guid> amigos, CancellationToken cancellationToken);
}
