using RPGuild.Domain.Clocks;

namespace RPGuild.Application.Clocks;

public interface IClockRepository
{
    /// <summary>
    /// Os Clocks da campanha (sem rastrear), na ordem da lista. Com <paramref name="soVisiveis"/>, só os visíveis para
    /// os jogadores.
    /// </summary>
    Task<IReadOnlyList<ClockDaCampanha>> DaCampanhaAsync(Guid campanhaId, bool soVisiveis, CancellationToken cancellationToken);

    /// <summary>
    /// O Clock rastreado, travado até o fim da transação (SELECT ... FOR UPDATE): dois avanços ao mesmo tempo
    /// acontecem um depois do outro. Null se não existe ou não é da campanha.
    /// </summary>
    Task<ClockDaCampanha?> BuscarParaAlterarAsync(Guid campanhaId, Guid clockId, CancellationToken cancellationToken);

    /// <summary>
    /// Todos os Clocks da campanha, rastreados.
    /// </summary>
    Task<IReadOnlyList<ClockDaCampanha>> TodosParaAlterarAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// A próxima posição livre (a maior + 1, ou 0).
    /// </summary>
    Task<int> ProximaOrdemAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task AdicionarAsync(ClockDaCampanha clock, CancellationToken cancellationToken);

    void Remover(ClockDaCampanha clock);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
