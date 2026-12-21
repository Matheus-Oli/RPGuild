using FluentValidation;
using RPGuild.Domain.Materiais;

namespace RPGuild.Application.Materiais;

/// <summary>
/// Materiais e fabricação do Atlas Natural Fantasy (Fabula Ultima, passo 15). O livro pede valor de 500 a 3.000 por
/// material; a API não impõe (o front só avisa).
/// </summary>
public static class RegrasDeMateriais
{
    /// <summary>
    /// O id do sistema "fu" (semeado em CampanhaConfiguration).
    /// </summary>
    public const int SistemaFabulaUltima = 6;

    public const int MaximoDeTiposNaFicha = 60;
    public const int MaximoDePedidosPendentes = 10;
    public const int TaxaDoArtesaoEmPercentual = 10;
    public const int PedidoItensMaximo = 2;
    public const int PedidoItemTamanhoMaximo = 8 * 1024;
    public const int NotaDoPedidoTamanhoMaximo = 300;

    public const string ArtesaoNpc = "npc";
    public const string ArtesaoArtefato = "artifact";
    public const string ArtesaoPersonagem = "pc";

    public static readonly IReadOnlySet<string> Artesaos =
        new HashSet<string> { ArtesaoNpc, ArtesaoArtefato, ArtesaoPersonagem };

    /// <summary>
    /// 10% do custo, arredondado para cima (só o artesão NPC cobra).
    /// </summary>
    public static int TaxaDoArtesao(string tipo, int custo) =>
        tipo == ArtesaoNpc ? (int)Math.Ceiling(custo * TaxaDoArtesaoEmPercentual / 100.0) : 0;
}

public sealed class SalvarMaterialRequestValidator : AbstractValidator<SalvarMaterialRequest>
{
    public SalvarMaterialRequestValidator()
    {
        RuleFor(r => r.Nome)
            .Cascade(CascadeMode.Stop)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome ao material.")
            .MaximumLength(MaterialDaCampanha.NomeTamanhoMaximo)
            .WithMessage($"O nome pode ter no máximo {MaterialDaCampanha.NomeTamanhoMaximo} caracteres.");
        RuleFor(r => r.ValorUnitario)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Informe o valor de cada unidade.")
            .InclusiveBetween(0, MaterialDaCampanha.ValorMaximo).WithMessage("O valor vai de 0 a 99.999.999 zênites.");
        RuleFor(r => r.Quantidade)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Informe a quantidade.")
            .InclusiveBetween(0, MaterialDaCampanha.QuantidadeMaxima).WithMessage("A quantidade vai de 0 a 999.");
        RuleFor(r => r.Nota)
            .MaximumLength(MaterialDaCampanha.NotaTamanhoMaximo)
            .WithMessage($"A nota pode ter no máximo {MaterialDaCampanha.NotaTamanhoMaximo} caracteres.");
    }
}

public sealed class DarMaterialRequestValidator : AbstractValidator<DarMaterialRequest>
{
    public DarMaterialRequestValidator()
    {
        RuleFor(r => r.FichaId).NotNull().WithMessage("Informe a ficha.");
        RuleFor(r => r.Quantidade).NotNull().InclusiveBetween(1, MaterialDaCampanha.QuantidadeMaxima)
            .WithMessage("A quantidade vai de 1 a 999.");
    }
}

public sealed class RecolherMaterialRequestValidator : AbstractValidator<RecolherMaterialRequest>
{
    public RecolherMaterialRequestValidator()
    {
        RuleFor(r => r.FichaId).NotNull().WithMessage("Informe a ficha.");
        RuleFor(r => r.MaterialId).Must(i => !string.IsNullOrWhiteSpace(i)).WithMessage("Informe o material da ficha.");
        RuleFor(r => r.Quantidade).NotNull().InclusiveBetween(1, MaterialDaCampanha.QuantidadeMaxima)
            .WithMessage("A quantidade vai de 1 a 999.");
    }
}

public sealed class CriarPedidoRequestValidator : AbstractValidator<CriarPedidoRequest>
{
    public CriarPedidoRequestValidator()
    {
        RuleFor(r => r.TipoDeArtesao)
            .Must(t => t is not null && RegrasDeMateriais.Artesaos.Contains(t))
            .WithMessage("Quem fabrica é \"npc\", \"artifact\" ou \"pc\".");
        RuleFor(r => r.NotaDoArtesao).MaximumLength(80).WithMessage("O nome do artesão pode ter no máximo 80 caracteres.");
        RuleFor(r => r.Nota).MaximumLength(RegrasDeMateriais.NotaDoPedidoTamanhoMaximo)
            .WithMessage($"A nota pode ter no máximo {RegrasDeMateriais.NotaDoPedidoTamanhoMaximo} caracteres.");
        RuleFor(r => r.Materiais).Must(m => m is { Count: >= 1 and <= 30 }).WithMessage("Escolha de 1 a 30 materiais.");
        RuleForEach(r => r.Materiais).ChildRules(m =>
        {
            m.RuleFor(x => x.Id).Must(i => !string.IsNullOrWhiteSpace(i)).WithMessage("Informe o material.");
            m.RuleFor(x => x.Quantidade).NotNull().InclusiveBetween(1, MaterialDaCampanha.QuantidadeMaxima)
                .WithMessage("A quantidade vai de 1 a 999.");
        });
        RuleFor(r => r.Itens).Must(i => i is { ValueKind: System.Text.Json.JsonValueKind.Array })
            .WithMessage("Mande o esboço como uma lista de itens.");
    }
}
