using RPGuild.Domain.ItensDaCampanha;

namespace RPGuild.Application.ItensDaCampanha;

public interface IItensDaCampanhaRepository
{
    /// <summary>
    /// Os itens da campanha (sem rastrear), por nome.
    /// </summary>
    Task<IReadOnlyList<ItemDaCampanha>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// O item rastreado. Null se não existe ou não é da campanha.
    /// </summary>
    Task<ItemDaCampanha?> BuscarAsync(Guid campanhaId, Guid itemId, CancellationToken cancellationToken);

    Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task AdicionarAsync(ItemDaCampanha item, CancellationToken cancellationToken);

    void Remover(ItemDaCampanha item);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
