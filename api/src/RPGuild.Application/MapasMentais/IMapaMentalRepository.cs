using RPGuild.Domain.MapasMentais;

namespace RPGuild.Application.MapasMentais;

public interface IMapaMentalRepository
{
    /// <summary>
    /// Os mapas mentais da campanha (sem rastrear), do mais antigo ao mais novo.
    /// </summary>
    Task<IReadOnlyList<MapaMental>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// O mapa mental, sem rastrear. Null se não existe ou não é da campanha.
    /// </summary>
    Task<MapaMental?> LerAsync(Guid campanhaId, Guid mapaId, CancellationToken cancellationToken);

    /// <summary>
    /// O mapa mental rastreado, travado até o fim da transação (SELECT ... FOR UPDATE): duas mudanças ao mesmo tempo
    /// entram uma depois da outra. Null se não existe ou não é da campanha.
    /// </summary>
    Task<MapaMental?> BuscarParaAlterarAsync(Guid campanhaId, Guid mapaId, CancellationToken cancellationToken);

    Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task AdicionarAsync(MapaMental mapa, CancellationToken cancellationToken);

    void Remover(MapaMental mapa);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
