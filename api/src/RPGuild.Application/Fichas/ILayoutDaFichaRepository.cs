using System.Text.Json;

namespace RPGuild.Application.Fichas;

public interface ILayoutDaFichaRepository
{
    /// <summary>
    /// O layout do usuário para a ficha (texto do JSONB), ou null se ele nunca salvou.
    /// </summary>
    Task<string?> BuscarAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken);

    /// <summary>
    /// Cria ou troca o layout, numa operação só no banco (upsert).
    /// </summary>
    Task SalvarAsync(Guid userId, Guid fichaId, string layout, DateTimeOffset agora, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga o layout, se existir.
    /// </summary>
    Task RemoverAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga, na hora, os layouts do usuário em todas as fichas da campanha (na saída do jogador).
    /// </summary>
    Task RemoverDoUsuarioNaCampanhaAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken);
}

/// <param name="Layout">Objeto JSON livre, definido pelo front.</param>
public sealed record SalvarLayoutRequest(JsonElement? Layout);

/// <param name="Layout">null se o usuário nunca salvou (vale o layout padrão).</param>
public sealed record LayoutDaFichaResponse(JsonElement? Layout);
