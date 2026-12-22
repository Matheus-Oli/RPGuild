using System.Text.Json;
using FluentValidation;
using RPGuild.Application.Comum;
using RPGuild.Domain.ItensDaCampanha;

namespace RPGuild.Application.ItensDaCampanha;

public static class RegrasDosItensDaCampanha
{
    /// <summary>
    /// O id do sistema "dnd2024" (semeado em CampanhaConfiguration).
    /// </summary>
    public const int SistemaDnd2024 = 1;

    public const int MaximoNaCampanha = 200;

    /// <summary>
    /// O que há de errado nos dados do item (null = serve).
    /// </summary>
    public static string? ProblemaNosDados(JsonElement dados)
    {
        if (dados.ValueKind != JsonValueKind.Object)
        {
            return "Os dados do item precisam ser um objeto.";
        }

        return dados.GetRawText().Length > ItemDaCampanha.PayloadTamanhoMaximo ? "Os dados do item passam de 8 KB." : null;
    }
}

public static class ErrosDosItensDaCampanha
{
    public static readonly Erro SoNoDnd = new(
        TipoErro.Conflito,
        "Só no D&D",
        "Os itens da campanha são só das campanhas de D&D 2024.",
        new Dictionary<string, object> { ["code"] = "campaign_items_only_dnd" });

    public static readonly Erro ItemNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Item não encontrado", "O item não existe ou não é desta campanha.");

    public static readonly Erro ItensDemais = new(
        TipoErro.Conflito, "Itens demais", "A campanha já tem itens demais: apague os que não usa mais.");

    public static Erro Invalido(string detalhe) => new(TipoErro.Validacao, "Item inválido", detalhe);
}

public sealed class SalvarItemDaCampanhaRequestValidator : AbstractValidator<SalvarItemDaCampanhaRequest>
{
    public SalvarItemDaCampanhaRequestValidator()
    {
        RuleFor(r => r.Nome)
            .Cascade(CascadeMode.Stop)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome ao item.")
            .MaximumLength(ItemDaCampanha.NomeTamanhoMaximo)
            .WithMessage($"O nome pode ter no máximo {ItemDaCampanha.NomeTamanhoMaximo} caracteres.");
        RuleFor(r => r.Dados).NotNull().WithMessage("Informe os dados do item.");
    }
}
