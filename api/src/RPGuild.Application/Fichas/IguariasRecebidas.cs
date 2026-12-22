namespace RPGuild.Application.Fichas;

/// <summary>
/// As iguarias do Gourmet (Atlas Natural Fantasy, p. 150–153) que um aliado recebe na ficha. A ficha de quem recebe
/// aplica o efeito quando o dono abre e confirma; aqui só se valida e guarda em <c>data.recipes.received</c>.
/// </summary>
public static class IguariasRecebidas
{
    public const int Maximo = 10;
    public const int MaximoDeEfeitos = 6;

    public static bool Valida(IguariaRequest r) =>
        !string.IsNullOrWhiteSpace(r.From) && r.From.Trim().Length <= 60
        && r.Level is >= 5 and <= 60
        && r.Effects is { Length: >= 1 and <= MaximoDeEfeitos }
        && r.Effects.All(e => e is { Effect: >= 1 and <= 12 } && (e.Option ?? string.Empty).Trim().Length <= 20);
}
