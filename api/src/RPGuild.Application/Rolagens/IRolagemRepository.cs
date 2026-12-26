using RPGuild.Application.Campanhas;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

public interface IRolagemRepository
{
    Task AdicionarAsync(Rolagem rolagem, CancellationToken cancellationToken);

    /// <summary>
    /// A rolagem, rastreada e travada até o fim da transação (SELECT ... FOR UPDATE). Só dentro de uma transação. Null
    /// se não existe.
    /// </summary>
    Task<Rolagem?> ParaAlterarAsync(Guid rolagemId, CancellationToken cancellationToken);

    /// <summary>
    /// O pedido (aberto ou encerrado), sem rastrear, com os chamados; ou null.
    /// </summary>
    Task<PedidoDeTeste?> PedidoAsync(Guid pedidoId, CancellationToken cancellationToken);

    /// <summary>
    /// A ficha (de qualquer campanha), com o mestre da campanha dela; null se não existe.
    /// </summary>
    Task<FichaParaRolar?> FichaAsync(Guid fichaId, CancellationToken cancellationToken);

    Task<PessoaGuardada> PessoaAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// As rolagens do filtro, das mais recentes para as mais antigas (desempate pelo id), depois do cursor.
    /// </summary>
    Task<IReadOnlyList<RolagemGuardada>> ListarAsync(
        FiltroDeRolagens filtro, CursorDeRolagens? apos, int quantidade, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga, de todas as campanhas, até <paramref name="lote"/> rolagens criadas antes do instante. Devolve quantas apagou.
    /// </summary>
    Task<int> ApagarCriadasAntesDeAsync(DateTimeOffset limite, int lote, CancellationToken cancellationToken);

    /// <summary>
    /// Trava a espera da bandeja do usuário na campanha até o fim da transação: duas rolagens ao mesmo tempo conferem a
    /// espera uma depois da outra. Só dentro de uma transação.
    /// </summary>
    Task TravarEsperaAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Quando foi a última rolagem de bandeja do usuário na campanha, ou null.
    /// </summary>
    Task<DateTimeOffset?> UltimaDeBandejaAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    Task<IReadOnlyList<PessoaGuardada>> PessoasAsync(
        Guid campanhaId, IReadOnlyCollection<Guid> userIds, CancellationToken cancellationToken);

    Task AdicionarAsync(PedidoDeTeste pedido, CancellationToken cancellationToken);

    /// <summary>
    /// O pedido, rastreado e com os chamados, travado até o fim da transação (SELECT ... FOR UPDATE): duas respostas ao
    /// mesmo tempo gravam uma depois da outra. Só dentro de uma transação. Null se não existe.
    /// </summary>
    Task<PedidoDeTeste?> PedidoParaAlterarAsync(Guid pedidoId, CancellationToken cancellationToken);

    /// <summary>
    /// O pedido aberto da campanha, rastreado e com os chamados; ou null. Com <paramref name="travar"/>, como
    /// <see cref="PedidoParaAlterarAsync"/>.
    /// </summary>
    Task<PedidoDeTeste?> PedidoAbertoAsync(Guid campanhaId, bool travar, CancellationToken cancellationToken);

    /// <summary>
    /// O pedido com as pessoas chamadas e o total de cada rolagem.
    /// </summary>
    Task<PedidoGuardado> GuardadoAsync(PedidoDeTeste pedido, CancellationToken cancellationToken);

    /// <summary>
    /// Os pedidos encerrados da campanha desde o instante, os encerrados mais recentemente primeiro.
    /// </summary>
    Task<IReadOnlyList<PedidoGuardado>> EncerradosAsync(
        Guid campanhaId, DateTimeOffset desde, int quantidade, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga, de todas as campanhas, até <paramref name="lote"/> pedidos (abertos ou encerrados) criados antes do instante.
    /// Devolve quantos apagou.
    /// </summary>
    Task<int> ApagarPedidosCriadosAntesDeAsync(DateTimeOffset limite, int lote, CancellationToken cancellationToken);

    /// <summary>
    /// Lança <see cref="PedidoAbertoJaExisteException"/> se outro pedido abriu na campanha ao mesmo tempo.
    /// </summary>
    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}

public sealed class PedidoAbertoJaExisteException(Exception inner)
    : Exception("Já existe um pedido de teste aberto nesta campanha.", inner);
