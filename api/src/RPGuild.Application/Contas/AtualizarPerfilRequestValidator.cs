using FluentValidation;

namespace RPGuild.Application.Contas;

/// <summary>
/// Formato dos campos. Se o avatar está na pasta do usuário, só dá para saber no caso de uso, que conhece o usuário.
/// </summary>
public sealed class AtualizarPerfilRequestValidator : AbstractValidator<AtualizarPerfilRequest>
{
    public AtualizarPerfilRequestValidator()
    {
        RuleFor(r => r.Nome).Nome();

        RuleFor(r => r.Nick).Nick();

        RuleFor(r => r.AvatarPath)
            .MaximumLength(RegrasDeConta.AvatarPathTamanhoMaximo)
            .WithMessage($"O caminho do avatar pode ter no máximo {RegrasDeConta.AvatarPathTamanhoMaximo} caracteres.");

        RuleFor(r => r.Bio)
            .MaximumLength(RegrasDePerfil.BioTamanhoMaximo)
            .WithMessage($"O texto sobre você pode ter no máximo {RegrasDePerfil.BioTamanhoMaximo} caracteres.");

        RuleFor(r => r.CostumaJogarComo!)
            .Must(RegrasDePerfil.Papeis.Contains)
            .When(r => r.CostumaJogarComo is not null)
            .WithMessage($"Deve ser um destes: {string.Join(", ", RegrasDePerfil.Papeis)}.")
            .OverridePropertyName(nameof(AtualizarPerfilRequest.CostumaJogarComo));

        RuleFor(r => r.SistemasFavoritos!)
            .Must(s => s.Count <= RegrasDePerfil.MaximoDeSistemasFavoritos && s.All(RegrasDePerfil.SlugDeSistemaValido))
            .When(r => r.SistemasFavoritos is not null)
            .WithMessage($"Escolha até {RegrasDePerfil.MaximoDeSistemasFavoritos} sistemas válidos.")
            .OverridePropertyName(nameof(AtualizarPerfilRequest.SistemasFavoritos));
    }
}
