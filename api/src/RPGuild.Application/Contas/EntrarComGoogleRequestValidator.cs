using FluentValidation;

namespace RPGuild.Application.Contas;

public sealed class EntrarComGoogleRequestValidator : AbstractValidator<EntrarComGoogleRequest>
{
    public EntrarComGoogleRequestValidator()
    {
        RuleFor(r => r.IdToken).NotEmpty().WithMessage("Informe o token do Google.");
    }
}
