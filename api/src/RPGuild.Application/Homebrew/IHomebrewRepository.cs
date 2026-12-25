using RPGuild.Domain.Homebrew;

namespace RPGuild.Application.Homebrew;

public interface IHomebrewRepository
{
    /// <summary>
    /// As criações da campanha (sem rastrear), por nome.
    /// </summary>
    Task<IReadOnlyList<CriacaoDaCampanha>> ListarAsync(Guid campanhaId, bool soLiberadas, CancellationToken cancellationToken);

    /// <summary>
    /// A criação rastreada. Null se não existe ou não é da campanha.
    /// </summary>
    Task<CriacaoDaCampanha?> BuscarAsync(Guid campanhaId, Guid id, CancellationToken cancellationToken);

    Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task AdicionarAsync(CriacaoDaCampanha criacao, CancellationToken cancellationToken);

    void Remover(CriacaoDaCampanha criacao);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
