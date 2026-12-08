using FluentValidation;

namespace RPGuild.Application.Contas;

public sealed class ExcluirContaRequestValidator : AbstractValidator<ExcluirContaRequest>
{
    public ExcluirContaRequestValidator()
    {
        // Qual dos dois vale depende da conta (com ou sem senha), e quem decide é o caso de uso.
        RuleFor(r => r.Senha)
            .NotEmpty().When(r => string.IsNullOrEmpty(r.IdToken)).WithMessage("Informe a senha atual.");
    }
}
