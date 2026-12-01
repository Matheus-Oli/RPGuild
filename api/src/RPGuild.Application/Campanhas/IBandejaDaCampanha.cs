using RPGuild.Application.Rolagens;
using RPGuild.Domain.Campanhas;

namespace RPGuild.Application.Campanhas;

/// <summary>
/// O que o detalhe da campanha precisa da bandeja (implementada pelo módulo de Rolagens).
/// </summary>
public interface IBandejaDaCampanha
{
    /// <summary>
    /// O modo, quem está com a bandeja aberta e o pedido aberto (com a CD só para o mestre).
    /// </summary>
    Task<BandejaDaCampanhaResponse> BandejaAsync(Campanha campanha, Guid userId, CancellationToken cancellationToken);
}
