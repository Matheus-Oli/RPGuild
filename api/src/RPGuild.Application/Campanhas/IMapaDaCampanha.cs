namespace RPGuild.Application.Campanhas;

/// <summary>
/// O que a exclusão da campanha precisa do mapa (implementada pelo repositório do mapa).
/// </summary>
public interface IMapaDaCampanha
{
    /// <summary>
    /// O path da imagem do mapa no storage, ou null.
    /// </summary>
    Task<string?> ImagemAsync(Guid campanhaId, CancellationToken cancellationToken);
}
