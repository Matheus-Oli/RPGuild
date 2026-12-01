using System.Text.Encodings.Web;
using System.Text.Json;
using FluentValidation;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

public static class RegrasDeDocumento
{
    public const int NomeDaPastaTamanhoMaximo = 80;
    public const int TituloTamanhoMaximo = 120;

    /// <summary>
    /// Limite do conteúdo, em bytes UTF-8 do JSON compacto (1 MB).
    /// </summary>
    public const int ConteudoTamanhoMaximo = 1024 * 1024;

    public const string TipoPasta = "folder";
    public const string TipoDocumento = "document";

    /// <summary>
    /// JSON compacto, sem escapar acentos: é assim que o conteúdo é gravado e medido.
    /// </summary>
    public static readonly JsonSerializerOptions Json = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    public static string Texto(this VisibilidadeDoDocumento visibilidade) =>
        visibilidade == VisibilidadeDoDocumento.Publica ? "public" : "private";

    /// <summary>
    /// "private" ou "public" (exatos); qualquer outro texto dá null.
    /// </summary>
    public static VisibilidadeDoDocumento? Visibilidade(string? texto) => texto switch
    {
        "private" => VisibilidadeDoDocumento.Privada,
        "public" => VisibilidadeDoDocumento.Publica,
        _ => null,
    };

    public static int Tamanho(JsonElement json) => JsonSerializer.SerializeToUtf8Bytes(json, Json).Length;

    /// <summary>
    /// O JSON do TipTap: um objeto com "type":"doc".
    /// </summary>
    public static bool EhDocDoTipTap(JsonElement? json) =>
        json is { ValueKind: JsonValueKind.Object } objeto
        && objeto.TryGetProperty("type", out var tipo)
        && tipo.ValueKind == JsonValueKind.String
        && tipo.GetString() == "doc";

    public static IRuleBuilderOptions<T, string> NomeDaPasta<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(nome => !string.IsNullOrWhiteSpace(nome)).WithMessage("Informe o nome da pasta.")
        .Must(nome => nome is null || nome.Trim().Length <= NomeDaPastaTamanhoMaximo)
        .WithMessage($"O nome pode ter no máximo {NomeDaPastaTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, string> TituloDoDocumento<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(titulo => !string.IsNullOrWhiteSpace(titulo)).WithMessage("Informe o título do documento.")
        .Must(titulo => titulo is null || titulo.Trim().Length <= TituloTamanhoMaximo)
        .WithMessage($"O título pode ter no máximo {TituloTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, ItemDaArvoreRequest?> ItemDaArvore<T>(this IRuleBuilder<T, ItemDaArvoreRequest?> regra) => regra
        .Must(item => item is null || item.Tipo is TipoPasta or TipoDocumento)
        .WithMessage($"O tipo precisa ser \"{TipoPasta}\" ou \"{TipoDocumento}\".");
}

public sealed class CriarPastaRequestValidator : AbstractValidator<CriarPastaRequest>
{
    public CriarPastaRequestValidator()
    {
        RuleFor(r => r.Nome).NomeDaPasta();
    }
}

public sealed class RenomearPastaRequestValidator : AbstractValidator<RenomearPastaRequest>
{
    public RenomearPastaRequestValidator()
    {
        RuleFor(r => r.Nome).NomeDaPasta();
    }
}

public sealed class CriarDocumentoRequestValidator : AbstractValidator<CriarDocumentoRequest>
{
    public CriarDocumentoRequestValidator()
    {
        RuleFor(r => r.Titulo).TituloDoDocumento();
    }
}

public sealed class SalvarDocumentoRequestValidator : AbstractValidator<SalvarDocumentoRequest>
{
    public SalvarDocumentoRequestValidator()
    {
        RuleFor(r => r.Titulo).TituloDoDocumento();
        RuleFor(r => r.Visibilidade)
            .Must(texto => RegrasDeDocumento.Visibilidade(texto) is not null)
            .WithMessage("A visibilidade precisa ser \"private\" ou \"public\".");
        RuleFor(r => r.Conteudo)
            .Cascade(CascadeMode.Stop)
            .Must(RegrasDeDocumento.EhDocDoTipTap).WithMessage("O conteúdo precisa ser o JSON do editor: um objeto com \"type\": \"doc\".")
            .Must(json => RegrasDeDocumento.Tamanho(json!.Value) <= RegrasDeDocumento.ConteudoTamanhoMaximo)
            .WithMessage("O conteúdo passa de 1 MB.");
    }
}

public sealed class MarcarDiarioRequestValidator : AbstractValidator<MarcarDiarioRequest>
{
    public MarcarDiarioRequestValidator()
    {
        RuleFor(r => r.Marcado).NotNull().WithMessage("Informe se o documento é o diário (marcado: true ou false).");
    }
}

public sealed class MoverItemRequestValidator : AbstractValidator<MoverItemRequest>
{
    public MoverItemRequestValidator()
    {
        RuleFor(r => r.Item).NotNull().WithMessage("Informe o item.").ItemDaArvore();
        RuleFor(r => r.AntesDe).ItemDaArvore();
    }
}
