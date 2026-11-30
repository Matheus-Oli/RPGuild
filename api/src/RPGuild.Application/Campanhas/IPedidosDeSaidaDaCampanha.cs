namespace RPGuild.Application.Campanhas;

/// <summary>
/// O que a campanha precisa da saída de player (o "Pedido enviado" do jogador no detalhe), implementado pelo módulo
/// Saída de player.
/// </summary>
public interface IPedidosDeSaidaDaCampanha
{
    /// <summary>
    /// O pedido de saída pendente do jogador na campanha, ou null.
    /// </summary>
    Task<PedidoDeSaidaResponse?> PendenteDoJogadorAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);
}

/// <summary>
/// Um pedido de saída, como o jogador vê (e como o POST devolve).
/// </summary>
public sealed record PedidoDeSaidaResponse(Guid Id, string? Mensagem, DateTimeOffset CriadoEm);
