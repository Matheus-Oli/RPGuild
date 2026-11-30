namespace RPGuild.Application.Tours;

public interface ITourRepository
{
    /// <summary>
    /// Só os tours que o usuário já viu, em ordem alfabética do nome do tour.
    /// </summary>
    Task<IReadOnlyList<TourVistoResponse>> ListarAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Grava a versão vista do tour, numa operação só no banco. Se já houver uma versão maior gravada, nada muda:
    /// a versão nunca diminui.
    /// </summary>
    Task MarcarVistoAsync(Guid userId, string tour, int versao, DateTimeOffset agora, CancellationToken cancellationToken);
}
