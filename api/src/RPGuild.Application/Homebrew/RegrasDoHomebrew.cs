using System.Text.Json;
using System.Text.Json.Nodes;
using FluentValidation;
using RPGuild.Application.Comum;
using RPGuild.Domain.Homebrew;

namespace RPGuild.Application.Homebrew;

public static class RegrasDoHomebrew
{
    // Os ids dos sistemas (semeados em CampanhaConfiguration).
    public const int SistemaDnd2024 = 1;
    public const int SistemaCallOfCthulhu = 4;
    public const int SistemaFabulaUltima = 6;

    /// <summary>
    /// A regra da mesa que liga a seção Homebrew.
    /// </summary>
    public const string Regra = "homebrew";

    public const int MaximoNaCampanha = 300;
    public const int MaximoDePartes = 10;

    /// <summary>
    /// Os tipos que o mestre cria em cada sistema; null: o sistema não tem homebrew.
    /// </summary>
    public static IReadOnlyList<string>? TiposDoSistema(int sistema) => sistema switch
    {
        SistemaCallOfCthulhu =>
            [TiposDeCriacao.Arma, TiposDeCriacao.Feitico, TiposDeCriacao.Pericia, TiposDeCriacao.Item, TiposDeCriacao.Ocupacao],
        SistemaDnd2024 =>
            [TiposDeCriacao.Arma, TiposDeCriacao.Feitico, TiposDeCriacao.Item, TiposDeCriacao.Talento, TiposDeCriacao.Especie, TiposDeCriacao.Antecedente, TiposDeCriacao.Classe, TiposDeCriacao.Subclasse],
        SistemaFabulaUltima =>
            [TiposDeCriacao.Arma, TiposDeCriacao.Armadura, TiposDeCriacao.Escudo, TiposDeCriacao.Acessorio, TiposDeCriacao.Feitico, TiposDeCriacao.PoderHeroico, TiposDeCriacao.Classe],
        _ => null,
    };

    /// <summary>
    /// O tipo é escolhido na criação da ficha: não se dá para uma ficha pronta.
    /// </summary>
    public static bool SoNaCriacaoDaFicha(string tipo) =>
        tipo is TiposDeCriacao.Ocupacao or TiposDeCriacao.Especie or TiposDeCriacao.Antecedente or TiposDeCriacao.Classe or TiposDeCriacao.Subclasse;

    /// <summary>
    /// As listas do <c>data</c> da ficha que o "Dar para…" pode mexer nos sistemas em que o front manda as partes
    /// (<see cref="DarCriacaoRequest.Partes"/>).
    /// </summary>
    public static IReadOnlyList<string> ListasDoSistema(int sistema) => sistema switch
    {
        SistemaDnd2024 => ["attacks", "inventory.equipment", "inventory.backpack", "spellcasting.spells", "feats", ListaDeRegistros],
        SistemaFabulaUltima => ["inventory.items", "spells", "heroicSkills"],
        _ => [],
    };

    /// <summary>
    /// No D&amp;D 2024, os registros próprios que a ficha guarda (magias, talentos, classes…), apontados pelo slug.
    /// </summary>
    public const string ListaDeRegistros = "homebrew";

    /// <summary>
    /// Põe a parte no fim da lista dela (caminho com ponto, como <c>inventory.items</c>) e devolve o patch só com essa
    /// lista. O registro que a ficha já tem não entra de novo.
    /// </summary>
    public static JsonObject Acrescentar(JsonObject dados, ParteDaCriacao parte)
    {
        var chaves = parte.Lista!.Split('.');
        var dono = dados;
        foreach (var chave in chaves[..^1])
        {
            if (dono[chave] is not JsonObject dentro)
            {
                dentro = [];
                dono[chave] = dentro;
            }

            dono = dentro;
        }

        if (dono[chaves[^1]] is not JsonArray lista)
        {
            lista = [];
            dono[chaves[^1]] = lista;
        }

        var copia = JsonNode.Parse(parte.Dados!.Value.GetRawText())!.AsObject();
        if (parte.Lista == ListaDeRegistros)
        {
            if (!lista.Any(x => x is JsonObject o && JsonNode.DeepEquals(o["slug"], copia["slug"])))
            {
                lista.Add(copia);
            }
        }
        else
        {
            copia["id"] = Guid.NewGuid().ToString();
            lista.Add(copia);
        }

        JsonNode patch = lista.DeepClone();
        foreach (var chave in chaves.Reverse())
        {
            patch = new JsonObject { [chave] = patch };
        }

        return patch.AsObject();
    }

    /// <summary>
    /// A lista do <c>data</c> da ficha de Call of Cthulhu em que cada tipo entra.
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
        .Must(d => d!.Value.GetRawText().Length <= CriacaoDaCampanha.PayloadTamanhoMaximo).WithMessage("Os dados passam de 48 KB.");
}

public static class ErrosDoHomebrew
{
    public static readonly Erro SistemaSemHomebrew = new(
        TipoErro.Conflito,
        "Sistema sem homebrew",
        "O sistema desta campanha ainda não tem homebrew.",
        new Dictionary<string, object> { ["code"] = "homebrew_unavailable" });

    public static readonly Erro TipoDeOutroSistema = new(
        TipoErro.Validacao, "Tipo de outro sistema", "Este tipo de criação não existe no sistema da campanha.");

    public static readonly Erro PartesInvalidas = new(
        TipoErro.Validacao, "Dados inválidos", "Diga em que listas da ficha a criação entra.");

    public static readonly Erro NaoEncontrada = new(
        TipoErro.NaoEncontrado, "Criação não encontrada", "A criação não existe ou não é desta campanha.");

    public static readonly Erro CriacoesDemais = new(
        TipoErro.Conflito, "Criações demais", "A campanha já tem criações demais: apague as que não usa mais.");

    public static readonly Erro SoNaCriacaoDaFicha = new(
        TipoErro.Conflito, "Não vai para uma ficha pronta", "Esta criação é escolhida ao criar a ficha ou ao subir de nível: libere para os jogadores.");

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
    public DarCriacaoRequestValidator()
    {
        RuleFor(r => r.FichaId).NotNull().WithMessage("Escolha a ficha.");
        RuleFor(r => r.Partes)
            .Must(p => p is null || p.Count <= RegrasDoHomebrew.MaximoDePartes)
            .WithMessage($"Mande no máximo {RegrasDoHomebrew.MaximoDePartes} partes.");
        RuleForEach(r => r.Partes).ChildRules(parte =>
        {
            parte.RuleFor(p => p.Lista).NotEmpty().WithMessage("Informe a lista.");
            parte.RuleFor(p => p.Dados).DadosDaCriacao();
        });
    }
}
