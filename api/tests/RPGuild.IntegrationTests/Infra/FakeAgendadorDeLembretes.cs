using System.Collections.Concurrent;
using RPGuild.Application.Sessoes;

namespace RPGuild.IntegrationTests.Infra;

/// <summary>
/// No lugar do Hangfire: só guarda os lembretes agendados e os jobs desagendados. Nenhum job roda.
/// </summary>
public sealed class FakeAgendadorDeLembretes : IAgendadorDeLembretes
{
    private readonly ConcurrentDictionary<string, (Guid LembreteId, DateTimeOffset Quando)> _agendados = new();

    public IReadOnlyDictionary<string, (Guid LembreteId, DateTimeOffset Quando)> Agendados => _agendados;

    public string Agendar(Guid lembreteId, DateTimeOffset quando)
    {
        var jobId = Guid.NewGuid().ToString();
        _agendados[jobId] = (lembreteId, quando);
        return jobId;
    }

    public void Desagendar(string jobId) => _agendados.TryRemove(jobId, out _);
}
