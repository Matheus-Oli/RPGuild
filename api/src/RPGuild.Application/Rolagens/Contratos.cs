using System.Globalization;
using System.Text.Json;
using FluentValidation;
using RPGuild.Application.Campanhas;
using RPGuild.Domain.Rolagens;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Rolagens;

/// <param name="CharacterId">A ficha usada (só as suas); sem ela, rolagem livre.</param>
/// <param name="Origem">"character" ou "tray".</param>
/// <param name="Descricao">Até 120 caracteres; vazia vira null.</param>
/// <param name="Formula">A notação de dados (veja <see cref="FormulaDeDados"/>), até 100 caracteres.</param>
/// <param name="Modo">"normal" (padrão), "advantage" ou "disadvantage". Vale só para esta rolagem.</param>
/// <param name="Visibilidade">"public" (padrão), "hidden" (escondida: quem rolou e o mestre veem; o mestre que esconde
/// pela bandeja faz a oculta dele) ou "gm_hidden" (só o mestre, só na bandeja). A "gm_blind" não é enviada: sai sozinha
/// na resposta a um pedido cego.</param>
/// <param name="Teste">O teste rolado. Para responder a um pedido, o mesmo tipo e chave do pedido.</param>
/// <param name="PedidoId">O pedido de teste que esta rolagem responde (precisa de ficha sua e do mesmo teste).</param>
public sealed record RolarRequest(
    Guid? CharacterId,
    string Origem,
    string? Descricao,
    string Formula,
    string? Modo,
    string? Visibilidade,
    TesteDaRolagemRequest? Teste,
    [property: JsonPropertyName("rollRequestId")] Guid? PedidoId = null);

/// <param name="Tipo">Ex.: "skill", "ability", "saving_throw".</param>
/// <param name="Chave">Ex.: "percepcao".</param>
public sealed record TesteDaRolagemRequest(string Tipo, string Chave);

public sealed class RolarRequestValidator : AbstractValidator<RolarRequest>
{
    public RolarRequestValidator()
    {
        RuleFor(r => r.Origem)
            .Must(origem => RegrasDeRolagem.Origem(origem) is not null)
            .WithMessage("A origem precisa ser \"character\" ou \"tray\".");

        RuleFor(r => r.Descricao)
            .Must(descricao => descricao is null || descricao.Trim().Length <= RegrasDeRolagem.DescricaoTamanhoMaximo)
            .WithMessage($"A descrição pode ter no máximo {RegrasDeRolagem.DescricaoTamanhoMaximo} caracteres.");

        // O resto da fórmula é conferido ao interpretá-la, com a posição e o motivo.
        RuleFor(r => r.Formula)
            .NotNull().WithMessage("Informe a fórmula.");

        RuleFor(r => r.Modo)
            .Must(modo => modo is null || RegrasDeRolagem.Modo(modo) is not null)
            .WithMessage("O modo precisa ser \"normal\", \"advantage\" ou \"disadvantage\".");

        RuleFor(r => r.Visibilidade)
            .Must(visibilidade => visibilidade != RegrasDeRolagem.Secreta)
            .WithMessage("A rolagem secreta não existe nesta versão.")
            .Must(visibilidade => visibilidade is null or RegrasDeRolagem.Secreta
                || (RegrasDeRolagem.Visibilidade(visibilidade) is { } lida && lida != VisibilidadeDaRolagem.CegaMestre))
            .WithMessage("A visibilidade precisa ser \"public\", \"hidden\" ou \"gm_hidden\".");

        When(r => r.Teste is not null, () =>
        {
            RuleFor(r => r.Teste!.Tipo).CampoDoTeste("tipo");
            RuleFor(r => r.Teste!.Chave).CampoDoTeste("chave");
        });
    }
}

internal static class RegrasDoTeste
{
    public static IRuleBuilderOptions<T, string> CampoDoTeste<T>(this IRuleBuilder<T, string> regra, string campo) => regra
        .Must(valor => !string.IsNullOrWhiteSpace(valor)).WithMessage($"Informe o {campo} do teste.")
        .Must(valor => valor is null || valor.Trim().Length <= RegrasDeRolagem.TesteCampoTamanhoMaximo)
        .WithMessage($"O {campo} do teste pode ter no máximo {RegrasDeRolagem.TesteCampoTamanhoMaximo} caracteres.");
}

/// <param name="Cursor">O <c>proximoCursor</c> da página anterior; sem ele, começa das mais recentes.</param>
/// <param name="Limit">Quantas por página: padrão 50, no máximo 100.</param>
public sealed record HistoricoDaFichaRequest(string? Cursor = null, int? Limit = null)
{
    public const int LimitePadrao = 50;
    public const int LimiteMaximo = 100;

    public int LimiteEfetivo => Math.Min(Limit ?? LimitePadrao, LimiteMaximo);
}

/// <param name="Limit">Quantas: padrão 20, no máximo 50.</param>
public sealed record FeedDeRolagensRequest(int? Limit = null)
{
    public const int LimitePadrao = 20;
    public const int LimiteMaximo = 50;

    public int LimiteEfetivo => Math.Min(Limit ?? LimitePadrao, LimiteMaximo);
}

/// <param name="Cursor">O <c>proximoCursor</c> da página anterior; sem ele, começa das mais recentes.</param>
/// <param name="Limit">Quantas por página: padrão 50, no máximo 100.</param>
/// <param name="CharacterId">Só as desta ficha.</param>
/// <param name="UserId">Só as de quem rolou.</param>
/// <param name="Livre">true: só as sem ficha; false: só as com ficha.</param>
/// <param name="Teste">Texto contido na descrição, sem diferenciar maiúsculas.</param>
/// <param name="Dia">Data (yyyy-MM-dd) no fuso de Agenda:FusoHorario.</param>
public sealed record PainelDeRolagensRequest(
    string? Cursor = null,
    int? Limit = null,
    Guid? CharacterId = null,
    Guid? UserId = null,
    bool? Livre = null,
    string? Teste = null,
    string? Dia = null)
{
    public const int LimitePadrao = 50;
    public const int LimiteMaximo = 100;
    public const string FormatoDoDia = "yyyy-MM-dd";

    public int LimiteEfetivo => Math.Min(Limit ?? LimitePadrao, LimiteMaximo);

    public static DateOnly? LerDia(string? dia) =>
        DateOnly.TryParseExact(dia, FormatoDoDia, CultureInfo.InvariantCulture, DateTimeStyles.None, out var data) ? data : null;
}

internal static class RegrasDaPaginacao
{
    public static IRuleBuilderOptions<T, int?> Limite<T>(this IRuleBuilder<T, int?> regra) => regra
        .GreaterThanOrEqualTo(1).WithMessage("O limite precisa ser pelo menos 1.");

    public static IRuleBuilderOptions<T, string?> Cursor<T>(this IRuleBuilder<T, string?> regra) => regra
        .Must(cursor => string.IsNullOrEmpty(cursor) || CursorDeRolagens.Decodificar(cursor) is not null)
        .WithMessage("Cursor inválido. Use o proximoCursor devolvido pela página anterior.");
}

public sealed class HistoricoDaFichaRequestValidator : AbstractValidator<HistoricoDaFichaRequest>
{
    public HistoricoDaFichaRequestValidator()
    {
        RuleFor(r => r.Limit).Limite();
        RuleFor(r => r.Cursor).Cursor();
    }
}

public sealed class FeedDeRolagensRequestValidator : AbstractValidator<FeedDeRolagensRequest>
{
    public FeedDeRolagensRequestValidator()
    {
        RuleFor(r => r.Limit).Limite();
    }
}

public sealed class PainelDeRolagensRequestValidator : AbstractValidator<PainelDeRolagensRequest>
{
    public PainelDeRolagensRequestValidator()
    {
        RuleFor(r => r.Limit).Limite();
        RuleFor(r => r.Cursor).Cursor();

        RuleFor(r => r.Teste)
            .Must(teste => teste is null || teste.Trim().Length <= RegrasDeRolagem.DescricaoTamanhoMaximo)
            .OverridePropertyName(NomesNaQuery.Busca)
            .WithMessage($"O texto do teste pode ter no máximo {RegrasDeRolagem.DescricaoTamanhoMaximo} caracteres.");

        RuleFor(r => r.Dia)
            .Must(dia => string.IsNullOrEmpty(dia) || PainelDeRolagensRequest.LerDia(dia) is not null)
            .WithMessage($"O dia precisa estar no formato {PainelDeRolagensRequest.FormatoDoDia}.");
    }
}

public sealed record TesteDaRolagemResponse(string Tipo, string Chave);

/// <param name="Id">Null se a ficha foi excluída depois da rolagem (o nome é o de quando rolou).</param>
public sealed record PersonagemDaRolagemResponse(Guid? Id, string Nome);

/// <summary>
/// O mesmo formato nas respostas, no RollCreated e no RollRevealed. Para quem não pode ver os valores (oculta, escondida
/// ou cega, ainda não revelada), <c>resultados</c> traz só <c>[{sides, count}]</c> de cada termo de dado e <c>total</c>
/// vem null: os valores nunca saem do servidor.
/// </summary>
/// <param name="Visibilidade">"public", "gm_hidden", "hidden" ou "gm_blind".</param>
/// <param name="ReveladaEm">Quando quem rolou revelou; null se não revelou.</param>
/// <param name="Personagem">Null na rolagem livre.</param>
/// <param name="Teste">O teste rolado ({type, key}), ou null.</param>
/// <param name="Resultados">Na ordem da fórmula: <c>{notation, sides, dice: [{value, dropped, exploded, rerolled,
/// valorAntes?}], subtotal}</c> nos termos de dado e <c>{constante}</c> nos números.</param>
public record RolagemResponse(
    Guid Id,
    Guid CampanhaId,
    PessoaDaCampanhaResponse Autor,
    PersonagemDaRolagemResponse? Personagem,
    string Origem,
    string? Descricao,
    string Formula,
    string FormulaFinal,
    string Modo,
    string Visibilidade,
    TesteDaRolagemResponse? Teste,
    JsonElement Resultados,
    int? Total,
    DateTimeOffset CriadaEm,
    DateTimeOffset? ReveladaEm = null);

/// <summary>
/// A rolagem como sai do POST e do RollCreated: traz também a cor atual do dado de quem rolou, lida na hora (não é
/// gravada em dice_rolls). As listas e o feed usam a <see cref="RolagemResponse"/> pura, porque não animam.
/// </summary>
public sealed record RolagemCriadaResponse : RolagemResponse
{
    public RolagemCriadaResponse(RolagemResponse rolagem, string? corDoDado) : base(rolagem)
    {
        CorDoDado = corDoDado;
    }

    /// <summary>
    /// Id de cor pronta ou hexadecimal #RRGGBB, ou null (o padrão do front).
    /// </summary>
    public string? CorDoDado { get; init; }
}

/// <param name="ProximoCursor">Null na última página.</param>
public sealed record PaginaDeRolagensResponse(IReadOnlyList<RolagemResponse> Itens, string? ProximoCursor);

/// <summary>
/// Uma rolagem como está guardada, com quem rolou (o avatar ainda é o path no storage).
/// </summary>
public sealed record RolagemGuardada(Rolagem Rolagem, PessoaGuardada Autor);

/// <summary>
/// O que a rolagem precisa saber da ficha.
/// </summary>
public sealed record FichaParaRolar(Guid Id, Guid CampanhaId, Guid DonoId, Guid MestreId, string Nome);

/// <summary>
/// Filtros das listas de rolagens. Todos opcionais, menos o início do período (os 7 dias).
/// </summary>
/// <param name="Livre">true: só as sem ficha; false: só as com ficha.</param>
/// <param name="Teste">Texto contido na descrição, sem diferenciar maiúsculas.</param>
/// <param name="Ate">Fim do período, exclusivo.</param>
public sealed record FiltroDeRolagens(
    DateTimeOffset Desde,
    Guid? CampanhaId = null,
    Guid? FichaId = null,
    Guid? AutorId = null,
    bool? Livre = null,
    string? Teste = null,
    DateTimeOffset? Ate = null);

/// <summary>
/// Nomes de query que não saem do <see cref="GlossarioDoContrato"/>: o filtro de texto do painel se chama "search" na
/// query, mas a propriedade (Teste) é "check" no corpo das rolagens.
/// </summary>
public static class NomesNaQuery
{
    public const string Busca = "search";
}
