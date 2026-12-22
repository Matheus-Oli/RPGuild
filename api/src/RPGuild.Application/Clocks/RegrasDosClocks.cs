using FluentValidation;
using RPGuild.Domain.Clocks;

namespace RPGuild.Application.Clocks;

/// <summary>
/// Os Clocks compartilhados do Fabula Ultima (passo 10): só em campanhas de Fabula Ultima, sem limite de quantidade.
/// </summary>
public static class RegrasDosClocks
{
    public const int NomeTamanhoMaximo = 80;

    /// <summary>
    /// O id do sistema "fu" (semeado em CampanhaConfiguration).
    /// </summary>
    public const int SistemaFabulaUltima = 6;

    public const string TipoProgresso = "progress";
    public const string TipoAmeaca = "threat";

    public static readonly IReadOnlySet<string> Tipos = new HashSet<string> { TipoProgresso, TipoAmeaca };
}

public sealed class SalvarClockRequestValidator : AbstractValidator<SalvarClockRequest>
{
    public SalvarClockRequestValidator()
    {
        RuleFor(r => r.Nome)
            .Cascade(CascadeMode.Stop)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome ao relógio.")
            .MaximumLength(RegrasDosClocks.NomeTamanhoMaximo)
            .WithMessage($"O nome pode ter no máximo {RegrasDosClocks.NomeTamanhoMaximo} caracteres.");
        RuleFor(r => r.Tipo)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Informe o tipo do relógio.")
            .Must(t => RegrasDosClocks.Tipos.Contains(t!)).WithMessage("O tipo é \"progress\" ou \"threat\".");
        RuleFor(r => r.Secoes)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Informe as seções.")
            .InclusiveBetween(ClockDaCampanha.SecoesMinimas, ClockDaCampanha.SecoesMaximas)
            .WithMessage($"O relógio tem de {ClockDaCampanha.SecoesMinimas} a {ClockDaCampanha.SecoesMaximas} seções.");
        RuleFor(r => r.VisivelParaJogadores).NotNull().WithMessage("Informe se os jogadores veem o relógio.");
    }
}

public sealed class AvancarClockRequestValidator : AbstractValidator<AvancarClockRequest>
{
    public AvancarClockRequestValidator()
    {
        RuleFor(r => r.Delta)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Informe quantas seções.")
            .Must(d => d is >= -ClockDaCampanha.SecoesMaximas and <= ClockDaCampanha.SecoesMaximas and not 0)
            .WithMessage($"O avanço vai de -{ClockDaCampanha.SecoesMaximas} a {ClockDaCampanha.SecoesMaximas}, sem 0.");
    }
}

public sealed class OrdenarClocksRequestValidator : AbstractValidator<OrdenarClocksRequest>
{
    public OrdenarClocksRequestValidator()
    {
        RuleFor(r => r.ClockIds).NotNull().WithMessage("Informe a ordem dos relógios.");
    }
}
