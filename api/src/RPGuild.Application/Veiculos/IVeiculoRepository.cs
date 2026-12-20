using RPGuild.Domain.Veiculos;

namespace RPGuild.Application.Veiculos;

public interface IVeiculoRepository
{
    /// <summary>
    /// Os veículos da campanha (sem rastrear), do mais antigo ao mais novo.
    /// </summary>
    Task<IReadOnlyList<VeiculoDoGrupo>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// O veículo rastreado, travado até o fim da transação (SELECT ... FOR UPDATE). Null se não existe ou não é da campanha.
    /// </summary>
    Task<VeiculoDoGrupo?> BuscarParaAlterarAsync(Guid campanhaId, Guid veiculoId, CancellationToken cancellationToken);

    Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task AdicionarAsync(VeiculoDoGrupo veiculo, CancellationToken cancellationToken);

    void Remover(VeiculoDoGrupo veiculo);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
