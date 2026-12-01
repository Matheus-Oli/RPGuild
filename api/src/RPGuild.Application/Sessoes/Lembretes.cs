using Microsoft.Extensions.Logging;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Sessoes;

namespace RPGuild.Application.Sessoes;

/// <summary>
/// Porta para agendar e desagendar o job de um lembrete (Hangfire, na Infrastructure).
/// </summary>
public interface IAgendadorDeLembretes
{
    /// <summary>
    /// Agenda o <see cref="LembreteDeSessaoJob"/> do lembrete para <paramref name="quando"/> e devolve o id do job.
    /// </summary>
    string Agendar(Guid lembreteId, DateTimeOffset quando);

    void Desagendar(string jobId);
}

public interface ILembreteRepository
{
    Task AdicionarAsync(LembreteDeSessao lembrete, CancellationToken cancellationToken);

    Task<LembreteDeSessao?> BuscarAsync(Guid lembreteId, CancellationToken cancellationToken);

    /// <summary>
    /// Os lembretes da sessão que ainda não foram enviados, rastreados.
    /// </summary>
    Task<IReadOnlyList<LembreteDeSessao>> NaoEnviadosAsync(Guid sessaoId, CancellationToken cancellationToken);

    void Remover(LembreteDeSessao lembrete);

    /// <summary>
    /// Marca como enviado só se ainda não foi (UPDATE ... WHERE enviado_em IS NULL). Devolve se marcou: se dois jobs
    /// rodarem juntos, só um marca e só ele avisa.
    /// </summary>
    Task<bool> MarcarEnviadoAsync(Guid lembreteId, DateTimeOffset agora, CancellationToken cancellationToken);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}

public static class TextoDoTipoDeLembrete
{
    public const string Antes24h = "24h";
    public const string Antes1h = "1h";

    /// <summary>
    /// Como fica no banco: 24h ou 1h.
    /// </summary>
    public static string Texto(this TipoDeLembrete tipo) => tipo switch
    {
        TipoDeLembrete.Antes24h => Antes24h,
        TipoDeLembrete.Antes1h => Antes1h,
        _ => throw new ArgumentOutOfRangeException(nameof(tipo), tipo, null),
    };

    public static TipoDeLembrete Ler(string texto) => texto switch
    {
        Antes24h => TipoDeLembrete.Antes24h,
        Antes1h => TipoDeLembrete.Antes1h,
        _ => throw new ArgumentException($"Tipo de lembrete desconhecido: \"{texto}\".", nameof(texto)),
    };
}

/// <summary>
/// Os lembretes de 24h e 1h de uma sessão. As linhas mudam dentro da transação da ação; os jobs antigos só são
/// desagendados depois de confirmar (se sobrar algum, ele não acha a linha e não envia nada).
/// </summary>
public sealed class LembretesDaSessao(
    ILembreteRepository lembretes,
    IAgendadorDeLembretes agendador,
    TimeProvider relogio,
    ILogger<LembretesDaSessao> logger)
{
    /// <summary>
    /// Tira os não enviados e agenda de novo para o horário atual da sessão; horário que já passou não é agendado.
    /// Devolve os jobs antigos, para <see cref="Desagendar"/> depois de confirmar. Use dentro da transação da ação: as
    /// remoções são salvas antes das linhas novas (o índice único é por sessão e tipo), e as novas ficam para quem chama.
    /// </summary>
    public async Task<IReadOnlyList<string>> AgendarAsync(Sessao sessao, CancellationToken cancellationToken)
    {
        var antigos = await RemoverNaoEnviadosAsync(sessao.Id, cancellationToken);
        if (antigos.Count > 0)
        {
            await lembretes.SalvarAlteracoesAsync(cancellationToken);
        }

        var agora = relogio.GetUtcNow();
        foreach (var tipo in Enum.GetValues<TipoDeLembrete>())
        {
            var quando = LembreteDeSessao.Quando(sessao.Inicio, tipo);
            if (quando <= agora)
            {
                continue;
            }

            var lembrete = LembreteDeSessao.Criar(sessao.Id, tipo, quando, agora);
            lembrete.Agendado(agendador.Agendar(lembrete.Id, quando));
            await lembretes.AdicionarAsync(lembrete, cancellationToken);
        }

        return antigos;
    }

    /// <summary>
    /// Tira os não enviados (sessão cancelada). Devolve os jobs, para <see cref="Desagendar"/> depois de salvar.
    /// Não salva.
    /// </summary>
    public Task<IReadOnlyList<string>> CancelarAsync(Guid sessaoId, CancellationToken cancellationToken) =>
        RemoverNaoEnviadosAsync(sessaoId, cancellationToken);

    /// <summary>
    /// Melhor esforço: um job que sobrar não acha a linha e não envia nada.
    /// </summary>
    public void Desagendar(IEnumerable<string> jobIds)
    {
        foreach (var jobId in jobIds)
        {
            try
            {
                agendador.Desagendar(jobId);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Falha ao desagendar o job de lembrete {JobId}", jobId);
            }
        }
    }

    private async Task<IReadOnlyList<string>> RemoverNaoEnviadosAsync(Guid sessaoId, CancellationToken cancellationToken)
    {
        var naoEnviados = await lembretes.NaoEnviadosAsync(sessaoId, cancellationToken);
        foreach (var lembrete in naoEnviados)
        {
            lembretes.Remover(lembrete);
        }

        return [.. naoEnviados.Select(l => l.JobId).OfType<string>()];
    }
}

/// <summary>
/// O job de um lembrete (avisos nº 24 e 25, só e-mail). Confere tudo de novo antes de enviar: a linha existe e não foi
/// enviada, a sessão existe, está agendada, ainda não começou e o horário da linha bate com o dela. Marca o envio antes
/// de avisar, para não mandar duas vezes. Vai para os convidados com vou ou talvez na hora do envio (não o mestre).
/// </summary>
public sealed class LembreteDeSessaoJob(
    ILembreteRepository lembretes,
    ISessaoRepository sessoes,
    INotificador notificador,
    TimeProvider relogio,
    ILogger<LembreteDeSessaoJob> logger)
{
    public async Task EnviarAsync(Guid lembreteId, CancellationToken cancellationToken)
    {
        var lembrete = await lembretes.BuscarAsync(lembreteId, cancellationToken);
        if (lembrete is null || lembrete.EnviadoEm is not null)
        {
            return;
        }

        var agora = relogio.GetUtcNow();
        var guardada = await sessoes.BuscarAsync(lembrete.SessionId, cancellationToken);
        if (guardada?.Sessao is not { EstaCancelada: false } sessao
            || sessao.Inicio <= agora
            || lembrete.EnviarEm != LembreteDeSessao.Quando(sessao.Inicio, lembrete.Tipo))
        {
            logger.LogInformation("Lembrete {LembreteId} não enviado: a sessão mudou, foi cancelada ou já começou", lembreteId);
            return;
        }

        if (!await lembretes.MarcarEnviadoAsync(lembreteId, agora, cancellationToken))
        {
            return;
        }

        var vao = guardada.Convidados.Where(c => c.Convite.Status is RespostaDaSessao.Vou or RespostaDaSessao.Talvez);
        foreach (var convidado in vao)
        {
            Aviso aviso = lembrete.Tipo == TipoDeLembrete.Antes24h
                ? new LembreteDe24h(sessao.Id, sessao.Titulo, sessao.CampaignId, guardada.CampanhaNome, sessao.Inicio, sessao.DuracaoMin)
                : new LembreteDe1h(sessao.Id, sessao.Titulo, sessao.CampaignId, guardada.CampanhaNome, sessao.Inicio, sessao.DuracaoMin);
            await notificador.NotificarAsync(convidado.Pessoa.Id, aviso, cancellationToken);
        }
    }
}
