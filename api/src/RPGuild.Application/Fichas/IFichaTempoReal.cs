using System.Text.Json;

namespace RPGuild.Application.Fichas;

/// <summary>
/// Porta para empurrar os eventos de ficha no hub de campanha (SignalR, na Api). Diferente dos eventos de campanha,
/// não vai para o grupo: só o dono da ficha e o mestre recebem, em todas as conexões deles.
/// Use pelo <see cref="EventosDaFicha"/>, que só chama depois de gravar e não deixa uma falha quebrar a requisição.
/// </summary>
public interface IFichaTempoReal
{
    Task FichaAtualizadaAsync(IReadOnlyCollection<Guid> userIds, FichaAtualizadaEvento evento, CancellationToken cancellationToken);

    Task FichaExcluidaAsync(IReadOnlyCollection<Guid> userIds, FichaExcluidaEvento evento, CancellationToken cancellationToken);

    /// <summary>
    /// Vai para o grupo da campanha, só com ids: cada tela busca de novo o que pode ver.
    /// </summary>
    Task ProntasMudaramAsync(ProntasMudaramEvento evento, CancellationToken cancellationToken);
}

/// <param name="Patch">Exatamente o JSON Merge Patch aplicado.</param>
public sealed record FichaAtualizadaEvento(Guid CharacterId, Guid CampanhaId, JsonElement Patch, DateTimeOffset AtualizadoEm);

public sealed record FichaExcluidaEvento(Guid CharacterId, Guid CampanhaId);

public sealed record ProntasMudaramEvento(Guid CharacterId, Guid CampanhaId);
