using FluentValidation;

namespace RPGuild.Application.Contas;

public sealed class ExcluirContaRequestValidator : AbstractValidator<ExcluirContaRequest>
{
    public ExcluirContaRequestValidator()
    {
        RuleFor(r => r.Senha).NotEmpty().WithMessage("Informe a senha atual.");
    }
}
