using FluentValidation;

namespace RPGuild.Application.Contas;

public sealed class AtualizarPreferenciasRequestValidator : AbstractValidator<AtualizarPreferenciasRequest>
{
    public AtualizarPreferenciasRequestValidator()
    {
        RuleFor(r => r.CorDoDado!)
            .Must(RegrasDePreferencias.CorDoDadoValida)
            .When(r => r.CorDoDado is not null)
            .WithMessage($"A cor do dado deve ser o id de uma cor pronta (minúsculas, números, \"-\" e \"_\", até {RegrasDePreferencias.CorDoDadoTamanhoMaximo} caracteres) ou um hexadecimal no formato #RRGGBB.")
            .OverridePropertyName(nameof(AtualizarPreferenciasRequest.CorDoDado));

        RuleFor(r => r.CorDaBandeja!)
            .Must(RegrasDePreferencias.CoresDaBandeja.Contains)
            .When(r => r.CorDaBandeja is not null)
            .WithMessage($"A cor da bandeja deve ser uma destas: {string.Join(", ", RegrasDePreferencias.CoresDaBandeja)}.")
            .OverridePropertyName(nameof(AtualizarPreferenciasRequest.CorDaBandeja));
    }
}
