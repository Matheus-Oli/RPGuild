using RPGuild.Domain.Mapas;

namespace RPGuild.Application.Mapas;

public interface IMapaRepository
{
    /// <summary>
    /// O mapa da campanha (sem rastrear), ou null se ainda não foi criado.
    /// </summary>
    Task<MapaDaCampanha?> BuscarAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// O mapa rastreado, criado desligado se ainda não existe, travado até o fim da transação (SELECT ... FOR UPDATE):
    /// a troca de imagem e um alfinete colocado ao mesmo tempo acontecem um depois do outro. Só dentro de uma transação.
    /// </summary>
    Task<MapaDaCampanha> GarantirParaAlterarAsync(Guid campanhaId, DateTimeOffset agora, CancellationToken cancellationToken);

    /// <summary>
    /// O mapa travado como em <see cref="GarantirParaAlterarAsync"/>, ou null se ainda não foi criado.
    /// </summary>
    Task<MapaDaCampanha?> BuscarParaAlterarAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// Os alfinetes da campanha com a ficha e o dono.
    /// </summary>
    Task<IReadOnlyList<AlfineteGuardado>> AlfinetesAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task<AlfineteGuardado> AlfineteAsync(Guid alfineteId, CancellationToken cancellationToken);

    /// <summary>
    /// A ficha, se é desta campanha, com o alfinete dela rastreado (se tem).
    /// </summary>
    Task<FichaNoMapa?> FichaAsync(Guid campanhaId, Guid fichaId, CancellationToken cancellationToken);

    Task AdicionarAlfineteAsync(AlfineteNoMapa alfinete, CancellationToken cancellationToken);

    void RemoverAlfinete(AlfineteNoMapa alfinete);

    /// <summary>
    /// Apaga, na hora, todos os alfinetes da campanha.
    /// </summary>
    Task RemoverAlfinetesAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
