namespace RPGuild.Application.Campanhas;

/// <summary>
/// O que a lista de membros precisa das rolagens (a última de cada um), implementado pelo módulo de Rolagens.
/// </summary>
public interface IRolagensDaCampanha
{
    /// <summary>
    /// Por usuário: a última rolagem pública dele na campanha criada a partir do instante. As ocultas não contam.
    /// </summary>
    Task<IReadOnlyDictionary<Guid, UltimaRolagemResponse>> UltimasPublicasAsync(
        Guid campanhaId, DateTimeOffset desde, CancellationToken cancellationToken);
}
