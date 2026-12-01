namespace RPGuild.Application.Sessoes;

/// <summary>
/// Configuração da agenda. O banco guarda tudo em UTC; o fuso só serve para escrever data e hora nos e-mails.
/// </summary>
public sealed class AgendaOptions
{
    public const string Secao = "Agenda";

    public const string FusoPadrao = "America/Sao_Paulo";

    /// <summary>
    /// Id IANA do fuso (ex.: America/Sao_Paulo).
    /// </summary>
    public string FusoHorario { get; set; } = FusoPadrao;

    public TimeZoneInfo Fuso() => TimeZoneInfo.FindSystemTimeZoneById(FusoHorario);
}

/// <summary>
/// Data e hora de uma sessão para os e-mails: "domingo, 29/11 às 20h (3 h)".
/// </summary>
public static class HorarioDaSessao
{
    private static readonly string[] DiasDaSemana = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

    public static string Formatar(DateTimeOffset inicio, int duracaoMin, TimeZoneInfo fuso)
    {
        var local = TimeZoneInfo.ConvertTime(inicio, fuso);
        var hora = local.Minute == 0 ? $"{local.Hour}h" : $"{local.Hour}h{local.Minute:00}";
        return $"{DiasDaSemana[(int)local.DayOfWeek]}, {local:dd'/'MM} às {hora} ({Duracao(duracaoMin)})";
    }

    private static string Duracao(int minutos) => (minutos / 60, minutos % 60) switch
    {
        (0, var m) => $"{m} min",
        (var h, 0) => $"{h} h",
        (var h, var m) => $"{h} h {m} min",
    };
}
