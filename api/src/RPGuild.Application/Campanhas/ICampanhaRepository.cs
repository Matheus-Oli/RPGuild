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
    /// Apaga a campanha; os jogadores e as posições nas grades vão junto (cascade no banco).
    /// </summary>
    void Remover(Campanha campanha);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
