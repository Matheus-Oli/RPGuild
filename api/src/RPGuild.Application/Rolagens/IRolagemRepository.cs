using RPGuild.Application.Campanhas;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

public interface IRolagemRepository
{
    Task AdicionarAsync(Rolagem rolagem, CancellationToken cancellationToken);

    /// <summary>
    /// A ficha (de qualquer campanha), com o mestre da campanha dela; null se não existe.
    /// </summary>
    Task<FichaParaRolar?> FichaAsync(Guid fichaId, CancellationToken cancellationToken);

    Task<PessoaGuardada> PessoaAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// As rolagens do filtro, das mais recentes para as mais antigas (desempate pelo id), depois do cursor.
    /// </summary>
    Task<IReadOnlyList<RolagemGuardada>> ListarAsync(
        FiltroDeRolagens filtro, CursorDeRolagens? apos, int quantidade, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga, de todas as campanhas, até <paramref name="lote"/> rolagens criadas antes do instante. Devolve quantas apagou.
    /// </summary>
    Task<int> ApagarCriadasAntesDeAsync(DateTimeOffset limite, int lote, CancellationToken cancellationToken);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
