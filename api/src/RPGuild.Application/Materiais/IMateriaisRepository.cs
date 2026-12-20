using RPGuild.Domain.Materiais;

namespace RPGuild.Application.Materiais;

public interface IMateriaisRepository
{
    /// <summary>
    /// O estoque da campanha (sem rastrear), por nome.
    /// </summary>
    Task<IReadOnlyList<MaterialDaCampanha>> EstoqueAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// O material rastreado, travado até o fim da transação (SELECT ... FOR UPDATE). Null se não existe ou não é da campanha.
    /// </summary>
    Task<MaterialDaCampanha?> BuscarParaAlterarAsync(Guid campanhaId, Guid materialId, CancellationToken cancellationToken);

    /// <summary>
    /// Um material do estoque com o mesmo nome e valor (para somar as unidades recolhidas), travado. Null se não há.
    /// </summary>
    Task<MaterialDaCampanha?> IgualParaAlterarAsync(
        Guid campanhaId, string nome, int valorUnitario, CancellationToken cancellationToken);

    Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task AdicionarAsync(MaterialDaCampanha material, CancellationToken cancellationToken);

    void Remover(MaterialDaCampanha material);

    /// <summary>
    /// Os pedidos da campanha, os mais novos primeiro (sem rastrear). Com <paramref name="donoId"/>, só os dele.
    /// </summary>
    Task<IReadOnlyList<PedidoDaLista>> PedidosAsync(Guid campanhaId, Guid? donoId, int limite, CancellationToken cancellationToken);

    /// <summary>
    /// O pedido rastreado, travado até o fim da transação. Null se não existe ou não é da campanha.
    /// </summary>
    Task<PedidoDeFabricacao?> BuscarPedidoParaAlterarAsync(Guid campanhaId, Guid pedidoId, CancellationToken cancellationToken);

    Task<int> PendentesDaFichaAsync(Guid fichaId, CancellationToken cancellationToken);

    Task AdicionarPedidoAsync(PedidoDeFabricacao pedido, CancellationToken cancellationToken);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}

/// <summary>
/// Uma linha da lista de pedidos, com o nome da ficha e do dono.
/// </summary>
public sealed record PedidoDaLista(PedidoDeFabricacao Pedido, string FichaNome, string DonoNome);
