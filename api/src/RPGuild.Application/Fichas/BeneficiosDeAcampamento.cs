namespace RPGuild.Application.Fichas;

/// <summary>
/// As Atividades de Acampamento do Atlas Natural Fantasy (Fabula Ultima, passo 14) cujo benefício fica ativo na ficha
/// de quem recebe. A lista espelha <c>web/.../fu/natural/acampamento.ts</c> (as que "ficam").
/// </summary>
public static class BeneficiosDeAcampamento
{
    public const int Maximo = 40;

    private static readonly HashSet<string> Atividades =
    [
        "combat-lessons", "magic-lessons", "massage", "motivational-message", "planning", "double-portion",
        "harvest", "exploration",
    ];

    public static bool Valido(BeneficioDeAcampamentoRequest r) =>
        Atividades.Contains(r.Activity)
        && !string.IsNullOrWhiteSpace(r.From) && r.From.Trim().Length <= 60
        && (r.Note ?? string.Empty).Trim().Length <= 200;
}
