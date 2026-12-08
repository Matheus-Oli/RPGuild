using FluentValidation;

namespace RPGuild.Application.Contas;

public sealed class DefinirSenhaRequestValidator : AbstractValidator<DefinirSenhaRequest>
{
    public DefinirSenhaRequestValidator()
    {
        RuleFor(r => r.Nova).Senha();
    }
}
