using RPGuild.Domain.SaidaDePlayer;

namespace RPGuild.Application.SaidaDePlayer;

public interface ISaidaRepository
{
    Task AdicionarAsync(PedidoDeSaida pedido, CancellationToken cancellationToken);

    /// <summary>
    /// O pedido rastreado (pode ser alterado e salvo), em qualquer status.
    /// </summary>
    Task<PedidoDeSaida?> BuscarAsync(Guid pedidoId, CancellationToken cancellationToken);

    /// <summary>
    /// O pedido pendente do jogador na campanha, rastreado, ou null.
    /// </summary>
    Task<PedidoDeSaida?> PendenteAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Os pendentes da campanha com o jogador, do mais antigo para o mais novo.
    /// </summary>
    Task<IReadOnlyList<PedidoComJogador>> ListarPendentesAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// Trava a linha do jogador em campaign_members até o fim da transação (SELECT ... FOR UPDATE) e diz se ela existe.
    /// Duas remoções do mesmo jogador ao mesmo tempo rodam uma depois da outra. Só dentro de uma transação.
    /// </summary>
    Task<bool> TravarJogadorAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga, na hora, a posição da campanha na grade do usuário e a linha dele em campaign_members, com a foto que
    /// ele tinha escolhido para ela. Devolve o path dessa foto, para apagar do storage depois do commit.
    /// </summary>
    Task<string?> TirarJogadorAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Dois pedidos pendentes ao mesmo tempo viram <see cref="PedidoDeSaidaPendenteJaExisteException"/>.
    /// </summary>
    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}

/// <summary>
/// Outro pedido pendente do mesmo jogador na mesma campanha entrou antes (índice único parcial).
/// </summary>
public sealed class PedidoDeSaidaPendenteJaExisteException(Exception inner)
    : Exception("Já existe um pedido de saída pendente para este jogador nesta campanha.", inner);
