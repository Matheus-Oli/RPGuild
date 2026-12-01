namespace RPGuild.Application.Campanhas;

/// <summary>
/// O que o detalhe e a exclusão da campanha precisam dos documentos (implementada pelo repositório de documentos).
/// </summary>
public interface IDocumentosDaCampanha
{
    /// <summary>
    /// O documento marcado como diário da campanha, ou null.
    /// </summary>
    Task<DiarioDaCampanhaResponse?> DiarioAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// Os documentos que o usuário vê: o mestre, todos; o jogador, os dele mais os públicos dos outros.
    /// </summary>
    Task<int> ContarVisiveisAsync(Guid campanhaId, Guid userId, bool ehMestre, CancellationToken cancellationToken);

    /// <summary>
    /// O conteúdo de todos os documentos da campanha (para achar as imagens antes da exclusão).
    /// </summary>
    Task<IReadOnlyList<string>> ConteudosAsync(Guid campanhaId, CancellationToken cancellationToken);
}
