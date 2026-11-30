using RPGuild.Domain.Sessoes;

namespace RPGuild.Application.Campanhas;

/// <summary>
/// O que a campanha precisa das sessões (próxima sessão, estatísticas, "Onde paramos" e presença), implementado pelo
/// módulo de Sessões. "Jogada" = passada (início + duração &lt;= agora) e não cancelada.
/// </summary>
public interface ISessoesDaCampanha
{
    /// <summary>
    /// Para cada campanha que tem uma, a próxima sessão agendada que ainda não passou.
    /// </summary>
    Task<IReadOnlyDictionary<Guid, ProximaSessaoGuardada>> ProximasAsync(
        IReadOnlyCollection<Guid> campanhaIds, DateTimeOffset agora, CancellationToken cancellationToken);

    /// <summary>
    /// Os convidados da sessão com a resposta, por nome.
    /// </summary>
    Task<IReadOnlyList<ConvidadoComResposta>> ConvidadosAsync(Guid sessaoId, CancellationToken cancellationToken);

    /// <summary>
    /// As sessões jogadas da campanha, da mais recente para a mais antiga.
    /// </summary>
    Task<IReadOnlyList<SessaoJogada>> JogadasAsync(Guid campanhaId, DateTimeOffset agora, CancellationToken cancellationToken);

    /// <summary>
    /// Por usuário: em quantas sessões jogadas ele foi convidado e em quantas delas a resposta é vou.
    /// </summary>
    Task<IReadOnlyDictionary<Guid, PresencaResponse>> PresencasAsync(Guid campanhaId, DateTimeOffset agora, CancellationToken cancellationToken);
}

public sealed record ProximaSessaoGuardada(Guid Id, Guid CampanhaId, string Titulo, DateTimeOffset Inicio, int DuracaoMin)
{
    public DateTimeOffset Fim => Inicio.AddMinutes(DuracaoMin);
}

public sealed record ConvidadoComResposta(PessoaGuardada Pessoa, RespostaDaSessao Status);

public sealed record SessaoJogada(Guid Id, string Titulo, DateTimeOffset Inicio, int DuracaoMin, string? Resumo);
