using RPGuild.Domain.Sessoes;

namespace RPGuild.Application.Sessoes;

public interface ISessaoRepository
{
    Task AdicionarAsync(Sessao sessao, CancellationToken cancellationToken);

    Task AdicionarConviteAsync(ConviteDeSessao convite, CancellationToken cancellationToken);

    void RemoverConvite(ConviteDeSessao convite);

    /// <summary>
    /// A sessão e os convites rastreados (podem ser alterados e salvos), com a campanha, o mestre e os convidados.
    /// Devolve também as canceladas.
    /// </summary>
    Task<SessaoGuardada?> BuscarAsync(Guid sessaoId, CancellationToken cancellationToken);

    /// <summary>
    /// As sessões agendadas da campanha. <paramref name="futuras"/>: as que ainda não passaram, da mais próxima para a
    /// mais distante; senão, as que já passaram, da mais recente para a mais antiga.
    /// </summary>
    Task<IReadOnlyList<SessaoGuardada>> ListarDaCampanhaAsync(
        Guid campanhaId, DateTimeOffset agora, bool futuras, CancellationToken cancellationToken);

    /// <summary>
    /// As sessões agendadas em que o usuário é mestre ou convidado (qualquer resposta) que se sobrepõem a [de, ate),
    /// por início.
    /// </summary>
    Task<IReadOnlyList<SessaoGuardada>> AgendaAsync(Guid userId, DateTimeOffset de, DateTimeOffset ate, CancellationToken cancellationToken);

    /// <summary>
    /// As sessões agendadas em que o usuário é mestre ou convidado com resposta diferente de nao_vou e que podem se
    /// sobrepor a [de, ate). O chamador confere a sobreposição exata.
    /// </summary>
    Task<IReadOnlyList<SessaoNaAgenda>> CompromissosAsync(Guid userId, DateTimeOffset de, DateTimeOffset ate, CancellationToken cancellationToken);

    /// <summary>
    /// As sessões agendadas da campanha que ainda não passaram e em que o usuário é convidado (qualquer resposta).
    /// </summary>
    Task<IReadOnlyList<Sessao>> FuturasDoConvidadoAsync(
        Guid campanhaId, Guid userId, DateTimeOffset agora, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga, na hora, os convites do usuário nessas sessões.
    /// </summary>
    Task RemoverConvitesAsync(IReadOnlyCollection<Guid> sessaoIds, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga, na hora, todos os convites de sessão do usuário, em qualquer campanha (na exclusão da conta).
    /// </summary>
    Task RemoverTodosOsConvitesAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Corridas nos convites viram <see cref="SessaoMudouAoMesmoTempoException"/>.
    /// </summary>
    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
