namespace RPGuild.Domain.Sessoes;

public enum StatusDaSessao
{
    Agendada,
    Cancelada,
}

/// <summary>
/// O que mudou numa edição da sessão. Título, início e duração avisam os convidados; início e duração mexem nos conflitos.
/// </summary>
public sealed record MudancasDaSessao(bool Titulo, bool Horario, bool Outros)
{
    public bool Alguma => Titulo || Horario || Outros;

    public bool Avisa => Titulo || Horario;
}

/// <summary>
/// Sessão de jogo de uma campanha, marcada pelo mestre. Cancelada, some das listas mas continua no banco.
/// Passada quando o fim (início + duração) chegou: o mestre ainda edita, mas os convidados não respondem mais.
/// </summary>
public sealed class Sessao
{
    private Sessao()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public string Titulo { get; private set; } = string.Empty;

    /// <summary>
    /// O "recado do mestre".
    /// </summary>
    public string? Descricao { get; private set; }

    /// <summary>
    /// O "Onde paramos".
    /// </summary>
    public string? Resumo { get; private set; }

    /// <summary>
    /// Em UTC.
    /// </summary>
    public DateTimeOffset Inicio { get; private set; }

    public int DuracaoMin { get; private set; }

    public StatusDaSessao Status { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public DateTimeOffset Fim => Inicio.AddMinutes(DuracaoMin);

    public bool EstaCancelada => Status == StatusDaSessao.Cancelada;

    public static Sessao Criar(
        Guid campanhaId, string titulo, string? descricao, string? resumo, DateTimeOffset inicio, int duracaoMin, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        Titulo = titulo,
        Descricao = descricao,
        Resumo = resumo,
        Inicio = inicio,
        DuracaoMin = duracaoMin,
        Status = StatusDaSessao.Agendada,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    /// <summary>
    /// Encostar (uma termina quando a outra começa) não conta.
    /// </summary>
    public static bool SeSobrepoem(DateTimeOffset inicioA, DateTimeOffset fimA, DateTimeOffset inicioB, DateTimeOffset fimB) =>
        inicioA < fimB && inicioB < fimA;

    public bool JaPassou(DateTimeOffset agora) => Fim <= agora;

    /// <summary>
    /// Troca os campos e devolve o que mudou (só se algo mudou o updated_at anda).
    /// </summary>
    public MudancasDaSessao Editar(
        string titulo, string? descricao, string? resumo, DateTimeOffset inicio, int duracaoMin, DateTimeOffset agora)
    {
        var mudancas = new MudancasDaSessao(
            Titulo: titulo != Titulo,
            Horario: inicio != Inicio || duracaoMin != DuracaoMin,
            Outros: descricao != Descricao || resumo != Resumo);
        if (!mudancas.Alguma)
        {
            return mudancas;
        }

        Titulo = titulo;
        Descricao = descricao;
        Resumo = resumo;
        Inicio = inicio;
        DuracaoMin = duracaoMin;
        UpdatedAt = agora;
        return mudancas;
    }

    public void Cancelar(DateTimeOffset agora)
    {
        if (EstaCancelada)
        {
            throw new InvalidOperationException("A sessão já está cancelada.");
        }

        Status = StatusDaSessao.Cancelada;
        UpdatedAt = agora;
    }
}
