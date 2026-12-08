using FluentValidation;

namespace RPGuild.Application.Contas;

public sealed class NickDisponivelRequestValidator : AbstractValidator<NickDisponivelRequest>
{
    public NickDisponivelRequestValidator()
    {
        RuleFor(r => r.Nick).Nick();
    }
}
