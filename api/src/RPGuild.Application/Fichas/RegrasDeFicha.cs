using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using FluentValidation;

namespace RPGuild.Application.Fichas;

public static class RegrasDeFicha
{
    public const int NomeTamanhoMaximo = 80;
    public const int RetratoPathTamanhoMaximo = 500;

    /// <summary>
    /// Limite de <c>dados</c> + <c>anotacoes</c> somados, em bytes UTF-8 do JSON compacto (512 KB).
    /// </summary>
    public const int DadosTamanhoMaximo = 512 * 1024;

    public static IRuleBuilderOptions<T, string> NomeDaFicha<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(nome => !string.IsNullOrWhiteSpace(nome)).WithMessage("Informe o nome da ficha.")
        .Must(nome => nome is null || nome.Trim().Length <= NomeTamanhoMaximo)
        .WithMessage($"O nome pode ter no máximo {NomeTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, string?> RetratoDaFicha<T>(this IRuleBuilder<T, string?> regra) => regra
        .MaximumLength(RetratoPathTamanhoMaximo).WithMessage($"O caminho do retrato pode ter no máximo {RetratoPathTamanhoMaximo} caracteres.");

    /// <summary>
    /// Ausente (null) vale: vira {}. Presente, precisa ser um objeto JSON.
    /// </summary>
    public static IRuleBuilderOptions<T, JsonElement?> ObjetoJsonOpcional<T>(this IRuleBuilder<T, JsonElement?> regra) => regra
        .Must(json => json is null || json.Value.ValueKind is JsonValueKind.Object or JsonValueKind.Null)
        .WithMessage("Precisa ser um objeto JSON.");

    /// <summary>
    /// JSON compacto, sem escapar acentos: é assim que a ficha é gravada e medida.
    /// </summary>
    public static readonly JsonSerializerOptions Json = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    public static int Tamanho(JsonNode? json) => json is null ? 0 : JsonSerializer.SerializeToUtf8Bytes(json, Json).Length;

    public static int Tamanho(JsonElement? json) => json is null ? 0 : JsonSerializer.SerializeToUtf8Bytes(json.Value, Json).Length;
}

public sealed class CriarFichaRequestValidator : AbstractValidator<CriarFichaRequest>
{
    public CriarFichaRequestValidator()
    {
        RuleFor(r => r.Nome).NomeDaFicha();
        RuleFor(r => r.RetratoPath).RetratoDaFicha();
        RuleFor(r => r.Dados).ObjetoJsonOpcional();
        RuleFor(r => r.Anotacoes).ObjetoJsonOpcional();
        RuleFor(r => r)
            .Must(r => RegrasDeFicha.Tamanho(r.Dados) + RegrasDeFicha.Tamanho(r.Anotacoes) <= RegrasDeFicha.DadosTamanhoMaximo)
            .OverridePropertyName(nameof(CriarFichaRequest.Dados))
            .WithMessage("Dados e anotações somados passam de 512 KB.");
    }
}

public sealed class ExcluirFichaRequestValidator : AbstractValidator<ExcluirFichaRequest>
{
    public ExcluirFichaRequestValidator()
    {
        RuleFor(r => r.ConfirmacaoNome)
            .Must(texto => !string.IsNullOrWhiteSpace(texto)).WithMessage("Digite o nome da ficha para confirmar.");
        RuleFor(r => r.ConfirmacaoFrase)
            .Must(texto => !string.IsNullOrWhiteSpace(texto)).WithMessage("Digite a frase de confirmação.");
    }
}

/// <summary>
/// A exclusão pede o nome da ficha e a frase, exatos (maiúsculas e acentos contam); só os espaços nas pontas são
/// ignorados. A mesma regra da exclusão de campanha.
/// </summary>
public static class ConfirmacaoDeExclusaoDaFicha
{
    public const string Frase = "desejo excluir a ficha";

    public static bool Confere(string nomeDaFicha, string? confirmacaoNome, string? confirmacaoFrase) =>
        string.Equals(confirmacaoNome?.Trim(), nomeDaFicha.Trim(), StringComparison.Ordinal)
        && string.Equals(confirmacaoFrase?.Trim(), Frase, StringComparison.Ordinal);
}

public sealed class LigarProntasRequestValidator : AbstractValidator<LigarProntasRequest>
{
    public LigarProntasRequestValidator()
    {
        RuleFor(r => r.Fichas)
            .Must(ids => ids is { Count: > 0 and <= 200 }).WithMessage("Escolha de 1 a 200 personagens.");
    }
}

public sealed class DisponibilizarFichaRequestValidator : AbstractValidator<DisponibilizarFichaRequest>
{
    public DisponibilizarFichaRequestValidator()
    {
        RuleFor(r => r.VisivelPara)
            .Must(ids => ids is null || ids.Count <= 100).WithMessage("Escolha no máximo 100 jogadores.");
    }
}
