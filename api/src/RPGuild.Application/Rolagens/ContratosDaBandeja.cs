using System.Text.Json.Serialization;
using FluentValidation;
using RPGuild.Application.Campanhas;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

/// <param name="Modo">"free", "only_on_request" ou "paused".</param>
public sealed record MudarModoDaBandejaRequest(string Modo);

public sealed class MudarModoDaBandejaRequestValidator : AbstractValidator<MudarModoDaBandejaRequest>
{
    public MudarModoDaBandejaRequestValidator()
    {
        RuleFor(r => r.Modo)
            .Must(modo => RegrasDaBandeja.Modo(modo) is not null)
            .WithMessage("O modo precisa ser \"free\", \"only_on_request\" ou \"paused\".");
    }
}

public sealed record ModoDaBandejaResponse(string Modo);

/// <param name="Tipo">"skill", "ability", "saving_throw" ou "initiative"; no Call of Cthulhu também "luck" e "sanity"; em
/// qualquer sistema, "free" (dados livres).</param>
/// <param name="Chave">Ex.: "percepcao"; em "free", a fórmula ("2d6+3"). A resposta precisa vir com o mesmo tipo e chave.</param>
/// <param name="Rotulo">O que aparece no card: "Percepção".</param>
/// <param name="Dificuldade">Call of Cthulhu: "regular", "hard" ou "extreme" (todos veem). Não se junta com a CD.</param>
/// <param name="Segundo">Call of Cthulhu, teste combinado: a segunda perícia, comparada com a mesma rolagem.</param>
/// <param name="Oposto">Call of Cthulhu, teste oposto: o outro lado (um jogador, ou o mestre com uma ficha de NPC) e o
/// teste dele. Com ele, <c>userIds</c> tem uma pessoa só.</param>
/// <param name="PerdaDeSanidade">Call of Cthulhu, só no teste de Sanidade: a perda no formato do livro ("1/1d6"). A
/// resposta precisa vir com a mesma perda, e o servidor a rola junto.</param>
/// <param name="Combate">Call of Cthulhu, teste oposto de combate corpo a corpo: o papel do lado chamado ("attacker" ou
/// "defender"; o outro lado fica com o outro papel). Cada lado responde com uma perícia ou um ataque com valor, à
/// escolha dele.</param>
/// <param name="DificuldadeNumerica">Fabula Ultima (<c>fu_check</c>): a Difficulty Level (1 a 99), que todos veem. Sem ela
/// (e sem oposto), é um Open Check. No Group Check, vale para o líder; os apoios rolam contra 10.</param>
/// <param name="Grupo">Fabula Ultima: Group Check, com o líder (um dos <c>userIds</c>); os outros chamados são os apoios.
/// O líder só rola depois de todos os apoios.</param>
/// <param name="Iniciativa">Fabula Ultima: o Group Check de Iniciativa do conflito (DEX + INS, com o grupo e a Difficulty
/// Level, que é a maior Initiative entre os adversários). Com ele, o grupo pode ter só o líder.</param>
/// <param name="DlEscondida">Fabula Ultima: a Difficulty Level vai na <c>dc</c>, que só o mestre vê (no lugar de
/// <c>dl</c>). Vale no Check com DL, no Group Check e na Iniciativa.</param>
public sealed record TesteDoPedidoRequest(
    string Tipo,
    string Chave,
    string Rotulo,
    [property: JsonPropertyName("difficulty")] string? Dificuldade = null,
    [property: JsonPropertyName("second")] TesteSimplesDoPedido? Segundo = null,
    [property: JsonPropertyName("opposed")] LadoOpostoDoPedido? Oposto = null,
    [property: JsonPropertyName("sanityLoss")] string? PerdaDeSanidade = null,
    [property: JsonPropertyName("combat")] string? Combate = null,
    [property: JsonPropertyName("dl")] int? DificuldadeNumerica = null,
    [property: JsonPropertyName("group")] GrupoDoPedido? Grupo = null,
    [property: JsonPropertyName("initiative")] bool? Iniciativa = null,
    [property: JsonPropertyName("hiddenDl")] bool? DlEscondida = null);

/// <summary>
/// Fabula Ultima, Group Check: quem é o líder.
/// </summary>
public sealed record GrupoDoPedido([property: JsonPropertyName("leaderId")] Guid LiderId);

/// <summary>
/// Um teste sem mais nada (a segunda perícia do combinado).
/// </summary>
public sealed record TesteSimplesDoPedido(string Tipo, string Chave, [property: JsonPropertyName("label")] string Rotulo);

/// <summary>
/// O outro lado do teste oposto: quem rola e o quê.
/// </summary>
public sealed record LadoOpostoDoPedido(Guid UserId, string Tipo, string Chave, [property: JsonPropertyName("label")] string Rotulo);

/// <param name="UserIds">Os jogadores chamados (pelo menos 1).</param>
/// <param name="Cd">A classe de dificuldade, que só o mestre vê.</param>
/// <param name="Cego">Teste cego: as respostas saem cegas, e nem o mestre vê o valor até quem rolou revelar.</param>
public sealed record CriarPedidoDeTesteRequest(TesteDoPedidoRequest Teste, IReadOnlyList<Guid> UserIds, int? Cd, bool? Cego = null);

public sealed class CriarPedidoDeTesteRequestValidator : AbstractValidator<CriarPedidoDeTesteRequest>
{
    public CriarPedidoDeTesteRequestValidator()
    {
        RuleFor(r => r.Teste).NotNull().WithMessage("Informe o teste.");
        When(r => r.Teste is not null, () =>
        {
            RuleFor(r => r.Teste.Tipo).TipoDoTeste();
            RuleFor(r => r.Teste.Chave).ChaveDoTeste();
            RuleFor(r => r.Teste.Rotulo).RotuloDoTeste();
            RuleFor(r => r.Teste.Dificuldade)
                .Must(dificuldade => dificuldade is null || NivelDeSucesso.Dificuldades.Contains(dificuldade))
                .WithMessage("A dificuldade precisa ser \"regular\", \"hard\" ou \"extreme\".");
            RuleFor(r => r.Teste)
                .Must(teste => teste.Segundo is null || teste.Oposto is null)
                .WithMessage("O teste é combinado ou oposto, não os dois.")
                .Must(teste => teste.Oposto is null || teste.Dificuldade is null)
                .WithMessage("No teste oposto não há dificuldade: vence o maior nível de sucesso.")
                .Must(teste => teste.PerdaDeSanidade is null || (teste.Tipo == "sanity" && teste.Segundo is null && teste.Oposto is null))
                .WithMessage("A perda de Sanidade só vale num teste de Sanidade simples.")
                .Must(teste => teste.PerdaDeSanidade is null || PerdaDeSanidade.Normalizar(teste.PerdaDeSanidade) is not null)
                .WithMessage("A perda de Sanidade precisa ser \"sucesso/fracasso\", como 1/1d6 ou 0/1d3.")
                .Must(teste => teste.Combate is null || RegrasDaBandeja.PapeisNoCombate.Contains(teste.Combate))
                .WithMessage("O papel no combate precisa ser \"attacker\" ou \"defender\".")
                .Must(teste => teste.Combate is null || teste.Oposto is not null)
                .WithMessage("O combate é um teste oposto: informe o outro lado.")
                .Must(teste => teste.Tipo != CheckDoFabulaUltima.Tipo || ChaveDoCheckValida(teste.Chave))
                .WithMessage("No teste do Fabula Ultima, a chave são dois atributos, como \"dex+ins\".")
                .Must(teste => teste.Tipo != RegrasDaBandeja.TipoLivre || RegrasDaBandeja.FormulaLivre(teste.Chave) is not null)
                .WithMessage("Nos dados livres, a chave é a fórmula com os dados, como \"2d6+3\".")
                .Must(teste => teste.Tipo != RegrasDaBandeja.TipoLivre
                    || (teste.Dificuldade is null && teste.Segundo is null && teste.Oposto is null))
                .WithMessage("Os dados livres não levam dificuldade, segunda perícia nem oposto.")
                .Must(teste => teste.Segundo?.Tipo != RegrasDaBandeja.TipoLivre && teste.Oposto?.Tipo != RegrasDaBandeja.TipoLivre)
                .WithMessage("Os dados livres não valem no teste combinado nem no oposto.")
                .Must(teste => teste.Tipo != CheckDoFabulaUltima.Tipo
                    || (teste.Dificuldade is null && teste.Segundo is null && teste.PerdaDeSanidade is null && teste.Combate is null))
                .WithMessage("O teste do Fabula Ultima não leva a dificuldade, o combinado, a perda de Sanidade nem o combate do Call of Cthulhu.")
                .Must(teste => (teste.DificuldadeNumerica is null && teste.Grupo is null && teste.Iniciativa is null && teste.DlEscondida is null)
                    || teste.Tipo == CheckDoFabulaUltima.Tipo)
                .WithMessage("O nível de dificuldade, o ND escondido, o grupo e a Iniciativa são do teste do Fabula Ultima.")
                .Must(teste => teste.DificuldadeNumerica is null or (>= 1 and <= CheckDoFabulaUltima.DificuldadeMaxima))
                .WithMessage($"O nível de dificuldade vai de 1 a {CheckDoFabulaUltima.DificuldadeMaxima}.")
                .Must(teste => teste.Oposto is null
                    || (teste.DificuldadeNumerica is null && teste.Grupo is null && teste.Iniciativa is null && teste.DlEscondida is null))
                .WithMessage("No teste oposto não há nível de dificuldade nem grupo: vence o maior resultado.")
                .Must(teste => teste.Tipo != CheckDoFabulaUltima.Tipo || teste.Oposto is null
                    || (teste.Oposto.Tipo == teste.Tipo && teste.Oposto.Chave.Trim() == teste.Chave.Trim()))
                .WithMessage("No teste oposto, os dois lados rolam o mesmo teste.")
                .Must(teste => teste.Iniciativa is not true
                    || (teste.Grupo is not null && (teste.DificuldadeNumerica is not null || teste.DlEscondida is true)
                        && teste.Chave.Trim() == ChaveDaIniciativa))
                .WithMessage($"A Iniciativa é um teste em grupo de \"{ChaveDaIniciativa}\", com o líder e o nível de dificuldade.");
            When(r => r.Teste.Grupo is not null, () =>
            {
                RuleFor(r => r.UserIds)
                    .Must((r, ids) => ids is not null && ids.Contains(r.Teste.Grupo!.LiderId))
                    .WithMessage("O líder precisa estar entre os chamados.")
                    .Must((r, ids) => r.Teste.Iniciativa is true || (ids is not null && ids.Distinct().Count() >= 2))
                    .WithMessage("O teste em grupo precisa do líder e de pelo menos um apoio.");
            });
            When(r => r.Teste.Segundo is not null, () =>
            {
                RuleFor(r => r.Teste.Segundo!.Tipo).TipoDoTeste();
                RuleFor(r => r.Teste.Segundo!.Chave).ChaveDoTeste();
                RuleFor(r => r.Teste.Segundo!.Rotulo).RotuloDoTeste();
            });
            When(r => r.Teste.Oposto is not null, () =>
            {
                RuleFor(r => r.Teste.Oposto!.Tipo).TipoDoTeste();
                RuleFor(r => r.Teste.Oposto!.Chave).ChaveDoTeste();
                RuleFor(r => r.Teste.Oposto!.Rotulo).RotuloDoTeste();
                RuleFor(r => r.UserIds)
                    .Must((r, ids) => ids is { Count: 1 } && ids[0] != r.Teste.Oposto!.UserId)
                    .WithMessage("No teste oposto, chame uma pessoa de cada lado (duas pessoas diferentes).");
            });
        });

        RuleFor(r => r.UserIds)
            .Must(ids => ids is { Count: > 0 }).WithMessage("Chame pelo menos um jogador.");

        RuleFor(r => r.Cd)
            .InclusiveBetween(RegrasDaBandeja.CdMinima, RegrasDaBandeja.CdMaxima)
            .WithMessage($"A CD vai de {RegrasDaBandeja.CdMinima} a {RegrasDaBandeja.CdMaxima}.")
            .Must((r, cd) => cd is null || (r.Teste?.Dificuldade is null && r.Teste?.Oposto is null && r.Teste?.Segundo is null))
            .WithMessage("A CD é do D&D: no Call of Cthulhu, use a dificuldade.")
            .Must((r, cd) => r.Teste?.Tipo != CheckDoFabulaUltima.Tipo || (cd is not null) == (r.Teste.DlEscondida is true))
            .WithMessage("No Fabula Ultima, a CD (dc) só vai com o ND escondido (hiddenDl), e o ND escondido precisa dela.")
            .Must((r, cd) => cd is null || r.Teste?.DlEscondida is not true || r.Teste.DificuldadeNumerica is null)
            .WithMessage("Com o ND escondido, o ND vai só na dc.");
    }

    /// <summary>
    /// Fabula Ultima: a chave do Check da Iniciativa do conflito.
    /// </summary>
    public const string ChaveDaIniciativa = "dex+ins";

    /// <summary>
    /// Dois atributos separados por "+" ("dex+ins", "mig+mig").
    /// </summary>
    public static bool ChaveDoCheckValida(string? chave) =>
        chave?.Trim().Split('+') is [var a, var b] && CheckDoFabulaUltima.Atributos.Contains(a) && CheckDoFabulaUltima.Atributos.Contains(b);
}

internal static class RegrasDoTesteDoPedido
{
    public static IRuleBuilderOptions<T, string> TipoDoTeste<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(tipo => RegrasDaBandeja.TiposDeTeste.Contains(tipo))
        .WithMessage("O tipo do teste precisa ser \"skill\", \"ability\", \"saving_throw\", \"initiative\", \"luck\", \"sanity\", \"fu_check\" ou \"free\".");

    public static IRuleBuilderOptions<T, string> ChaveDoTeste<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(chave => !string.IsNullOrWhiteSpace(chave)).WithMessage("Informe a chave do teste.")
        .Must(chave => chave is null || chave.Trim().Length <= RegrasDaBandeja.ChaveDoTesteTamanhoMaximo)
        .WithMessage($"A chave do teste pode ter no máximo {RegrasDaBandeja.ChaveDoTesteTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, string> RotuloDoTeste<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(rotulo => !string.IsNullOrWhiteSpace(rotulo)).WithMessage("Informe o rótulo do teste.")
        .Must(rotulo => rotulo is null || rotulo.Trim().Length <= RegrasDaBandeja.RotuloDoTesteTamanhoMaximo)
        .WithMessage($"O rótulo do teste pode ter no máximo {RegrasDaBandeja.RotuloDoTesteTamanhoMaximo} caracteres.");
}

/// <param name="Dificuldade">Call of Cthulhu: "regular", "hard" ou "extreme".</param>
/// <param name="Segundo">Call of Cthulhu, combinado: a segunda perícia.</param>
/// <param name="Oposto">Call of Cthulhu, oposto: o outro lado.</param>
/// <param name="PerdaDeSanidade">Call of Cthulhu, teste de Sanidade: a perda, normalizada ("1/1d6").</param>
/// <param name="DificuldadeNumerica">Fabula Ultima: a Difficulty Level (todos veem).</param>
/// <param name="Grupo">Fabula Ultima: Group Check, com o líder.</param>
/// <param name="Iniciativa">Fabula Ultima: a Iniciativa do conflito.</param>
/// <param name="DlEscondida">Fabula Ultima: a DL está na <c>dc</c>, que só o mestre vê.</param>
public sealed record TesteDoPedidoResponse(
    string Tipo,
    string Chave,
    string Rotulo,
    [property: JsonPropertyName("difficulty"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Dificuldade = null,
    [property: JsonPropertyName("second"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] TesteSimplesDoPedido? Segundo = null,
    [property: JsonPropertyName("opposed"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] LadoOpostoDoPedido? Oposto = null,
    [property: JsonPropertyName("sanityLoss"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? PerdaDeSanidade = null,
    [property: JsonPropertyName("combat"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Combate = null,
    [property: JsonPropertyName("dl"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? DificuldadeNumerica = null,
    [property: JsonPropertyName("group"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] GrupoDoPedido? Grupo = null,
    [property: JsonPropertyName("initiative"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? Iniciativa = null,
    [property: JsonPropertyName("hiddenDl"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? DlEscondida = null);

/// <param name="Total">Null quando quem recebe não pode ver o valor (resposta escondida ou cega, ainda não revelada).</param>
/// <param name="Teste">Call of Cthulhu: o teste da rolagem com o valor e o nível, com a mesma regra do total; null sem
/// ele.</param>
/// <param name="Personagem">O nome da ficha com que rolou (no teste oposto contra um NPC, o nome dele).</param>
public sealed record RolagemDoChamadoResponse(
    Guid Id,
    int? Total,
    [property: JsonPropertyName("check"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] TesteDaRolagemResponse? Teste = null,
    [property: JsonPropertyName("characterName"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Personagem = null);

/// <param name="Rolagem">Null enquanto não rolou.</param>
/// <param name="Sucesso">Só para o mestre, com CD e depois de rolar: total ≥ CD. Os jogadores nunca recebem.</param>
public sealed record ChamadoResponse(
    Guid UserId,
    string Nome,
    string Nick,
    string? AvatarUrl,
    RolagemDoChamadoResponse? Rolagem,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? Sucesso);

/// <summary>
/// O mesmo formato nas respostas, no detalhe da campanha, no feed e no RollRequestChanged. <c>cd</c> e <c>sucesso</c> só
/// existem na versão do mestre.
/// </summary>
/// <param name="Status">"open" ou "closed".</param>
/// <param name="Cd">Só para o mestre.</param>
/// <param name="Cego">Teste cego: nem o mestre vê os valores das respostas até quem rolou revelar.</param>
public sealed record PedidoDeTesteResponse(
    Guid Id,
    TesteDoPedidoResponse Teste,
    string Status,
    IReadOnlyList<ChamadoResponse> Chamados,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Cd,
    bool Cego,
    DateTimeOffset CriadoEm,
    DateTimeOffset? EncerradoEm);

/// <summary>
/// A bandeja no detalhe da campanha.
/// </summary>
/// <param name="Modo">"free", "only_on_request" ou "paused".</param>
/// <param name="AbertaPor">Quem está com a bandeja aberta agora.</param>
/// <param name="Pedido">O pedido de teste aberto, ou null.</param>
/// <param name="Alvos">Fabula Ultima: os alvos do conflito (sem as defesas escondidas, para quem não é o mestre).</param>
public sealed record BandejaDaCampanhaResponse(
    string Modo,
    IReadOnlyList<PessoaDaCampanhaResponse> AbertaPor,
    PedidoDeTesteResponse? Pedido,
    [property: JsonPropertyName("targets")] IReadOnlyList<AlvoDoConflito> Alvos);

/// <summary>
/// Uma linha do histórico curto: uma rolagem ou um pedido encerrado.
/// </summary>
/// <param name="Tipo">"roll" ou "roll_request".</param>
public sealed record ItemDoFeedResponse(
    string Tipo,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] RolagemResponse? Rolagem,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] PedidoDeTesteResponse? Pedido)
{
    public const string TipoRolagem = "roll";
    public const string TipoPedido = "roll_request";
}

/// <summary>
/// Um pedido como está guardado, com as pessoas chamadas (o avatar ainda é o path) e o total de cada rolagem.
/// </summary>
public sealed record PedidoGuardado(
    PedidoDeTeste Pedido, IReadOnlyDictionary<Guid, PessoaGuardada> Pessoas, IReadOnlyDictionary<Guid, TotalDoChamado> Totais);

/// <summary>
/// O total da rolagem de um chamado, com o que decide quem pode vê-lo.
/// </summary>
/// <param name="Teste">O JSON do teste da rolagem, ou null.</param>
/// <param name="Personagem">O nome da ficha na hora da rolagem.</param>
public sealed record TotalDoChamado(
    int Total, VisibilidadeDaRolagem Visibilidade, bool Revelada, string? Teste = null, string? Personagem = null);
