using System.Text.Json;
using FluentValidation;
using RPGuild.Domain.Tecnosferas;

namespace RPGuild.Application.Tecnosferas;

/// <summary>
/// O baú de tecnosferas do Atlas Techno Fantasy (Fabula Ultima, passo 16).
/// </summary>
public static class RegrasDeTecnosferas
{
    public const int MaximoNoBau = 200;
    public const int MaximoDeMnemosferasNaFicha = 30;
    public const int MaximoDeHoplosferasNaFicha = 80;

    public static readonly IReadOnlySet<string> Tipos =
        new HashSet<string> { EsferaDoBau.Mnemosfera, EsferaDoBau.Hoplosfera };

    /// <summary>
    /// O que há de errado nos dados da esfera (null = serve).
    /// </summary>
    public static string? ProblemaNosDados(string tipo, JsonElement dados)
    {
        if (dados.ValueKind != JsonValueKind.Object)
        {
            return "Os dados da tecnosfera precisam ser um objeto.";
        }

        if (dados.GetRawText().Length > EsferaDoBau.PayloadTamanhoMaximo)
        {
            return "Os dados da tecnosfera passam de 4 KB.";
        }

        if (tipo == EsferaDoBau.Hoplosfera
            && !(dados.TryGetProperty("catalog", out var catalogo)
                && catalogo.ValueKind == JsonValueKind.String
                && !string.IsNullOrWhiteSpace(catalogo.GetString())))
        {
            return "Escolha qual é a hoplosfera.";
        }

        if (tipo == EsferaDoBau.Mnemosfera
            && dados.TryGetProperty("skills", out var poderes)
            && poderes.ValueKind != JsonValueKind.Array)
        {
            return "Os poderes da mnemosfera precisam ser uma lista.";
        }

        return null;
    }
}

public sealed class SalvarEsferaRequestValidator : AbstractValidator<SalvarEsferaRequest>
{
    public SalvarEsferaRequestValidator()
    {
        RuleFor(r => r.Nome)
            .Cascade(CascadeMode.Stop)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome à tecnosfera.")
            .MaximumLength(EsferaDoBau.NomeTamanhoMaximo)
            .WithMessage($"O nome pode ter no máximo {EsferaDoBau.NomeTamanhoMaximo} caracteres.");
        RuleFor(r => r.Dados).NotNull().WithMessage("Informe os dados da tecnosfera.");
    }
}

public sealed class PegarEsferaRequestValidator : AbstractValidator<PegarEsferaRequest>
{
    public PegarEsferaRequestValidator() =>
        RuleFor(r => r.FichaId).NotNull().WithMessage("Informe a ficha.");
}

public sealed class GuardarEsferaRequestValidator : AbstractValidator<GuardarEsferaRequest>
{
    public GuardarEsferaRequestValidator()
    {
        RuleFor(r => r.FichaId).NotNull().WithMessage("Informe a ficha.");
        RuleFor(r => r.EsferaId).Must(i => !string.IsNullOrWhiteSpace(i)).WithMessage("Informe a tecnosfera da ficha.");
    }
}
