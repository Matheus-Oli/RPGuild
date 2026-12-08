using FluentValidation;

namespace RPGuild.Application.Contas;

public sealed class CompletarCadastroDoGoogleRequestValidator : AbstractValidator<CompletarCadastroDoGoogleRequest>
{
    public CompletarCadastroDoGoogleRequestValidator()
    {
        RuleFor(r => r.TokenDeCadastro).NotEmpty().WithMessage("Informe o token de cadastro.");

        RuleFor(r => r.Nick).Nick();

        RuleFor(r => r.Nome).Nome();
    }
}
