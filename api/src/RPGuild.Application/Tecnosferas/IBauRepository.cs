using RPGuild.Domain.Tecnosferas;

namespace RPGuild.Application.Tecnosferas;

public interface IBauRepository
{
    /// <summary>
    /// O baú da campanha (sem rastrear), por tipo e nome.
    /// </summary>
    Task<IReadOnlyList<EsferaDoBau>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// A esfera rastreada, travada até o fim da transação (SELECT ... FOR UPDATE). Null se não existe ou não é da campanha.
    /// </summary>
    Task<EsferaDoBau?> BuscarParaAlterarAsync(Guid campanhaId, Guid esferaId, CancellationToken cancellationToken);

    Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task AdicionarAsync(EsferaDoBau esfera, CancellationToken cancellationToken);

    void Remover(EsferaDoBau esfera);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
