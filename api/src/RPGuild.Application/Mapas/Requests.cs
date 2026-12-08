using FluentValidation;

namespace RPGuild.Application.Mapas;

public sealed class MudarMapaRequestValidator : AbstractValidator<MudarMapaRequest>
{
    public MudarMapaRequestValidator()
    {
        RuleFor(r => r.Ligado).NotNull().WithMessage("Informe se o mapa está ligado.");
        RuleFor(r => r.ImagemPath)
            .MaximumLength(RegrasDoMapa.ImagemPathTamanhoMaximo)
            .WithMessage($"O caminho da imagem pode ter no máximo {RegrasDoMapa.ImagemPathTamanhoMaximo} caracteres.");
    }
}

public sealed class ColocarAlfineteRequestValidator : AbstractValidator<ColocarAlfineteRequest>
{
    public ColocarAlfineteRequestValidator()
    {
        RuleFor(r => r.X).Cascade(CascadeMode.Stop).Coordenada("x");
        RuleFor(r => r.Y).Cascade(CascadeMode.Stop).Coordenada("y");
    }
}

internal static class RegrasDeValidacaoDoMapa
{
    public static IRuleBuilderOptions<T, double?> Coordenada<T>(this IRuleBuilder<T, double?> regra, string nome) => regra
        .NotNull().WithMessage($"Informe o {nome}.")
        .Must(v => v is >= 0 and <= 1).WithMessage($"O {nome} vai de 0 a 1.");
}
