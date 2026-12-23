using RPGuild.Domain.Notificacoes;

namespace RPGuild.Application.Notificacoes;

public interface IAssinaturaDePushRepository
{
    Task<IReadOnlyList<AssinaturaDePush>> ListarAsync(IReadOnlyCollection<Guid> userIds, CancellationToken cancellationToken);

    /// <summary>
    /// Grava no lugar da que tiver o mesmo endereço e deixa a pessoa com no máximo <paramref name="maximo"/>, as mais novas.
    /// </summary>
    Task GuardarAsync(AssinaturaDePush assinatura, int maximo, CancellationToken cancellationToken);

    Task ApagarDoUsuarioAsync(Guid userId, string endereco, CancellationToken cancellationToken);

    Task ApagarTodasDoUsuarioAsync(Guid userId, CancellationToken cancellationToken);

    Task ApagarAsync(IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken);
}
