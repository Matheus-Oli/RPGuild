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

        RuleFor(r => r.DadosSalvos!)
            .Must(dados => dados.Count <= RegrasDePreferencias.MaximoDeDadosSalvos)
            .WithMessage($"Dá para guardar até {RegrasDePreferencias.MaximoDeDadosSalvos} dados personalizados.")
            .Must(dados => dados.All(RegrasDePreferencias.DadoSalvoValido))
            .WithMessage("Cada dado guardado deve ser um dado personalizado, no formato #RRGGBB ou #RRGGBB/#RRGGBB/textura/material.")
            .When(r => r.DadosSalvos is not null)
            .OverridePropertyName(nameof(AtualizarPreferenciasRequest.DadosSalvos));
    }
}
