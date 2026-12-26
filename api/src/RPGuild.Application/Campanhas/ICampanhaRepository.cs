using RPGuild.Domain.Campanhas;

namespace RPGuild.Application.Campanhas;

public interface ICampanhaRepository
{
    /// <summary>
    /// A campanha nasce com o chat dela, com o mestre dentro.
    /// </summary>
    Task AdicionarAsync(Campanha campanha, CancellationToken cancellationToken);

    /// <summary>
    /// Põe o usuário como jogador (o aceite do convite), também no chat da campanha.
    /// </summary>
    Task AdicionarJogadorAsync(MembroDaCampanha membro, CancellationToken cancellationToken);

    Task<Campanha?> BuscarPorIdAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task<bool> EhJogadorAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    Task<CampanhaGuardada?> BuscarComPessoasAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// Campanhas em que o usuário é mestre ou jogador, na ordem da grade dele.
    /// </summary>
    Task<IReadOnlyList<CampanhaGuardada>> ListarDoUsuarioAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// A foto que a pessoa escolheu para a campanha, rastreada, ou null se vale a do perfil.
    /// </summary>
    Task<FotoNaCampanha?> FotoAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Os paths no storage de todas as fotos escolhidas para a campanha.
    /// </summary>
    Task<IReadOnlyList<string>> PathsDasFotosAsync(Guid campanhaId, CancellationToken cancellationToken);

    void Adicionar(FotoNaCampanha foto);

    void Remover(FotoNaCampanha foto);

    /// <summary>
    /// Apaga a campanha; os jogadores e as posições nas grades vão junto (cascade no banco).
    /// </summary>
    void Remover(Campanha campanha);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}

/// <summary>
/// As campanhas canceladas (mestre banido). Só estes métodos as enxergam; o <see cref="ICampanhaRepository"/> as esconde.
/// </summary>
public interface ICampanhasCanceladasRepository
{
    /// <summary>
    /// As campanhas em que a pessoa é mestre, rastreadas: as normais ou as canceladas.
    /// </summary>
    Task<IReadOnlyList<Campanha>> DoMestreAsync(Guid mestreId, bool canceladas, CancellationToken cancellationToken);

    /// <summary>
    /// As canceladas até o instante, rastreadas.
    /// </summary>
    Task<IReadOnlyList<Campanha>> CanceladasAntesDeAsync(DateTimeOffset limite, CancellationToken cancellationToken);

    Task<CampanhaGuardada?> BuscarCanceladaAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// As canceladas em que a pessoa é jogadora, a que acaba antes primeiro.
    /// </summary>
    Task<IReadOnlyList<CampanhaGuardada>> CanceladasDoJogadorAsync(Guid userId, CancellationToken cancellationToken);
}
