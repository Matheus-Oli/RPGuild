using FluentValidation;
using RPGuild.Domain.Taberna;

namespace RPGuild.Application.Taberna;

public sealed class DarApelidoRequestValidator : AbstractValidator<DarApelidoRequest>
{
    public DarApelidoRequestValidator() => RuleFor(r => r.Apelido)
        .Must(apelido => Limpar(apelido).Length <= Amizade.ApelidoTamanhoMaximo)
        .WithMessage($"O apelido pode ter até {Amizade.ApelidoTamanhoMaximo} caracteres.");

    /// <summary>
    /// Numa linha só, sem espaços sobrando e sem o caractere nulo, que o Postgres não guarda.
    /// </summary>
    public static string Limpar(string? apelido) =>
        string.Join(' ', (apelido ?? string.Empty).Split([' ', '\0', '\t', '\r', '\n'], StringSplitOptions.RemoveEmptyEntries));
}
