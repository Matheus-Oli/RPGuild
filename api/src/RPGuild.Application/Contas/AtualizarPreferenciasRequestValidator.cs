using FluentValidation;

namespace RPGuild.Application.Contas;

public sealed class AtualizarPreferenciasRequestValidator : AbstractValidator<AtualizarPreferenciasRequest>
{
    public AtualizarPreferenciasRequestValidator()
    {
        RuleFor(r => r.CorDoDado!)
            .Must(RegrasDePreferencias.CorDoDadoValida)
            .When(r => r.CorDoDado is not null)
            .WithMessage("O dado deve ser o id de um dado pronto (minúsculas, números, \"-\" e \"_\", até 32 caracteres) ou um dado personalizado, no formato #RRGGBB ou #RRGGBB/#RRGGBB/textura/material.")
            .OverridePropertyName(nameof(AtualizarPreferenciasRequest.CorDoDado));

        RuleFor(r => r.CorDaBandeja!)
            .Must(RegrasDePreferencias.CoresDaBandeja.Contains)
            .When(r => r.CorDaBandeja is not null)
            .WithMessage($"A cor da bandeja deve ser uma destas: {string.Join(", ", RegrasDePreferencias.CoresDaBandeja)}.")
            .OverridePropertyName(nameof(AtualizarPreferenciasRequest.CorDaBandeja));
    }
}
