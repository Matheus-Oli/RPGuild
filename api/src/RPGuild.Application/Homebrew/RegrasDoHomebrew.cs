using System.Text.Json;
using FluentValidation;
using RPGuild.Application.Comum;
using RPGuild.Domain.Homebrew;

namespace RPGuild.Application.Homebrew;

public static class RegrasDoHomebrew
{
    /// <summary>
    /// O id do sistema "coc" (semeado em CampanhaConfiguration).
    /// </summary>
    public const int SistemaCallOfCthulhu = 4;

    public const int MaximoNaCampanha = 300;

    /// <summary>
    /// A lista do <c>data</c> da ficha em que cada tipo entra. A ocupação não entra em ficha pronta: só na criação.
    /// </summary>
    public static string? ListaNaFicha(string tipo) => tipo switch
    {
        TiposDeCriacao.Arma => "weapons",
        TiposDeCriacao.Feitico => "spells",
        TiposDeCriacao.Pericia => "otherSkills",
        TiposDeCriacao.Item => "possessions",
        _ => null,
    };

    public static IRuleBuilderOptions<T, string?> NomeDaCriacao<T>(this IRuleBuilderInitial<T, string?> regra) => regra
        .Cascade(CascadeMode.Stop)
        .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome.")
        .Must(n => n!.Trim().Length <= CriacaoDaCampanha.NomeTamanhoMaximo)
        .WithMessage($"O nome pode ter no máximo {CriacaoDaCampanha.NomeTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, JsonElement?> DadosDaCriacao<T>(this IRuleBuilderInitial<T, JsonElement?> regra) => regra
        .Cascade(CascadeMode.Stop)
        .Must(d => d is { ValueKind: JsonValueKind.Object }).WithMessage("Os dados precisam ser um objeto.")
        .Must(d => d!.Value.GetRawText().Length <= CriacaoDaCampanha.PayloadTamanhoMaximo).WithMessage("Os dados passam de 16 KB.");
}

public static class ErrosDoHomebrew
{
    public static readonly Erro SoNoCallOfCthulhu = new(
        TipoErro.Conflito,
        "Só no Call of Cthulhu",
        "O homebrew da campanha é só das campanhas de Call of Cthulhu.",
        new Dictionary<string, object> { ["code"] = "homebrew_only_coc" });

    public static readonly Erro NaoEncontrada = new(
        TipoErro.NaoEncontrado, "Criação não encontrada", "A criação não existe ou não é desta campanha.");

    public static readonly Erro CriacoesDemais = new(
        TipoErro.Conflito, "Criações demais", "A campanha já tem criações demais: apague as que não usa mais.");

    public static readonly Erro OcupacaoNaoSeDa = new(
        TipoErro.Conflito, "Ocupação não vai para a ficha", "A ocupação é escolhida na criação da ficha: libere para os jogadores.");

    public static readonly Erro FichaNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Ficha não encontrada", "A ficha não existe ou não é desta campanha.");

    public static readonly Erro FichaGrandeDemais = new(
        TipoErro.Conflito, "Ficha cheia", "A ficha chegou ao tamanho máximo.");
}

public sealed class CriarCriacaoRequestValidator : AbstractValidator<CriarCriacaoRequest>
{
    public CriarCriacaoRequestValidator()
    {
        RuleFor(r => r.Tipo).Must(t => t is not null && TiposDeCriacao.Todos.Contains(t))
            .WithMessage($"O tipo precisa ser um destes: {string.Join(", ", TiposDeCriacao.Todos)}.");
        RuleFor(r => r.Nome).NomeDaCriacao();
        RuleFor(r => r.Dados).DadosDaCriacao();
    }
}

public sealed class EditarCriacaoRequestValidator : AbstractValidator<EditarCriacaoRequest>
{
    public EditarCriacaoRequestValidator()
    {
        RuleFor(r => r.Nome).NomeDaCriacao();
        RuleFor(r => r.Dados).DadosDaCriacao();
    }
}

public sealed class LiberarCriacaoRequestValidator : AbstractValidator<LiberarCriacaoRequest>
{
    public LiberarCriacaoRequestValidator() =>
        RuleFor(r => r.Liberada).NotNull().WithMessage("Informe se os jogadores veem.");
}

public sealed class DarCriacaoRequestValidator : AbstractValidator<DarCriacaoRequest>
{
    public DarCriacaoRequestValidator() => RuleFor(r => r.FichaId).NotNull().WithMessage("Escolha a ficha.");
}
