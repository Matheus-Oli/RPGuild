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
/// <param name="DadosDeBonus">Call of Cthulhu: dados de bônus (0 a 2) no único 1d100 da fórmula. Um anula um de penalidade.
/// Não se junta com vantagem ou desvantagem.</param>
/// <param name="DadosDePenalidade">Call of Cthulhu: dados de penalidade (0 a 2) no único 1d100 da fórmula.</param>
/// <param name="ForcadaDe">Call of Cthulhu: a rolagem fracassada que esta força (sua, da mesma ficha e do mesmo teste, com
/// valor, ainda não forçada nem com Sorte gasta; não vale em Sorte, Sanidade nem teste oposto).</param>
/// <param name="ComoForcou">O que o investigador faz para forçar (opcional, até 200 caracteres).</param>
public sealed record RolarRequest(
    Guid? CharacterId,
    string Origem,
    string? Descricao,
    string Formula,
    string? Modo,
    string? Visibilidade,
    TesteDaRolagemRequest? Teste,
    [property: JsonPropertyName("rollRequestId")] Guid? PedidoId = null,
    [property: JsonPropertyName("bonusDice")] int? DadosDeBonus = null,
    [property: JsonPropertyName("penaltyDice")] int? DadosDePenalidade = null,
    [property: JsonPropertyName("pushedFrom")] Guid? ForcadaDe = null,
    [property: JsonPropertyName("pushNote")] string? ComoForcou = null);

/// <param name="Tipo">Ex.: "skill", "ability", "saving_throw"; no Call of Cthulhu também "luck" e "sanity".</param>
/// <param name="Chave">Ex.: "percepcao".</param>
/// <param name="Alvo">Call of Cthulhu: o valor da perícia ou característica (0 a 999). Com ele, a fórmula precisa ser um
/// 1d100 sozinho (com ou sem bônus e penalidade), e o servidor grava o nível de sucesso junto.</param>
/// <param name="Segundo">Call of Cthulhu, teste combinado: a segunda perícia, comparada com a mesma rolagem.</param>
/// <param name="PerdaDeSanidade">Call of Cthulhu, só no teste de Sanidade (com valor): a perda no formato do livro
/// ("1/1d6"). O servidor rola o lado do nível e grava em <c>sanityLoss</c>.</param>
/// <param name="AlvoDeInt">A INT do investigador, com a perda: se ele perder 5 ou mais, o servidor rola o teste de INT
/// junto.</param>
/// <param name="Dificuldade">Call of Cthulhu, com valor: a dificuldade do teste ("regular", "hard" ou "extreme"), como o
/// alcance de uma arma de fogo ou a primeira conjuração de um feitiço. Fica gravada, e o front mostra se passou.</param>
/// <param name="Atributos">Fabula Ultima, só no tipo <c>fu_check</c> (e obrigatório nele): os dois atributos do Check
/// ("dex", "ins", "mig" ou "wlp"; pode repetir). A fórmula precisa ser de dois dados de d6 a d12, com ou sem
/// modificador.</param>
/// <param name="DificuldadeNumerica">Fabula Ultima, opcional: a Difficulty Level (1 a 99). Com ela, o servidor grava se
/// passou.</param>
/// <param name="BondComOLider">Fabula Ultima, só no Support Check de um Group Check pedido pelo mestre: a força (1 a 3) do
/// Bond do apoio com o líder. O card do pedido soma a maior entre os apoios que passaram.</param>
/// <param name="Arma">Fabula Ultima, ataque (Accuracy Check): a arma, o "n" do dano (HR + n, já com os bônus da ficha) e
/// o tipo. O servidor grava o dano com o HR sorteado.</param>
/// <param name="AlvoId">Fabula Ultima, ataque: um dos alvos do conflito da bandeja. O servidor usa a Defense dele como a
/// Difficulty Level (e, se ela é escondida, não a grava: só o "passou"). Não se junta com a <c>dl</c>.</param>
/// <param name="Feitico">Fabula Ultima, feitiço ofensivo (Magic Check, passo 8): o nome e, se causa dano, o "n" (HR + n)
/// e o tipo. O servidor grava o dano com o HR sorteado.</param>
/// <param name="EstudoDe">Fabula Ultima, passo 18: a ficha de NPC estudada (chave <c>study</c>, Check de INS + INS sem
/// <c>dl</c>). O servidor grava a faixa do resultado (7+, 10+, 13+) em <c>study</c>; o que cada faixa revela vem de
/// <c>GET /api/campaigns/{id}/rolls/{rollId}/study</c>.</param>
/// <param name="AlvosIds">Fabula Ultima, feitiço ofensivo: um ou mais alvos do conflito. Um Magic Check só para todos
/// (p. 116): o servidor marca, para cada um, se a Magic Defense dele foi alcançada. Não se junta com a <c>dl</c>.</param>
public sealed record TesteDaRolagemRequest(
    string Tipo,
    string Chave,
    [property: JsonPropertyName("target")] int? Alvo = null,
    [property: JsonPropertyName("second")] SegundoTesteRequest? Segundo = null,
    [property: JsonPropertyName("sanityLoss")] string? PerdaDeSanidade = null,
    [property: JsonPropertyName("intTarget")] int? AlvoDeInt = null,
    [property: JsonPropertyName("difficulty")] string? Dificuldade = null,
    [property: JsonPropertyName("attributes")] IReadOnlyList<string>? Atributos = null,
    [property: JsonPropertyName("dl")] int? DificuldadeNumerica = null,
    [property: JsonPropertyName("leaderBond")] int? BondComOLider = null,
    [property: JsonPropertyName("weapon")] ArmaDoAtaqueRequest? Arma = null,
    [property: JsonPropertyName("targetId")] Guid? AlvoId = null,
    [property: JsonPropertyName("spell")] FeiticoDoCheckRequest? Feitico = null,
    [property: JsonPropertyName("targetIds")] IReadOnlyList<Guid>? AlvosIds = null,
    [property: JsonPropertyName("studyNpc")] Guid? EstudoDe = null);

/// <param name="Nome">O nome do feitiço ("Ignis").</param>
/// <param name="Dano">O "n" do dano (HR + n), já com os bônus da ficha; null se o feitiço não causa dano.</param>
/// <param name="TipoDeDano">Com o dano: o tipo, como na arma.</param>
public sealed record FeiticoDoCheckRequest(
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("damage")] int? Dano = null,
    [property: JsonPropertyName("damageType")] string? TipoDeDano = null);

/// <param name="Nome">O nome da arma ("Rapier").</param>
/// <param name="Dano">O "n" do dano (HR + n), já com os bônus da ficha.</param>
/// <param name="TipoDeDano">"physical", "air", "bolt", "dark", "earth", "fire", "ice", "light" ou "poison".</param>
/// <param name="Magica">Rare Item com a Quality Magical (passo 7): contra um alvo do conflito, vale a Magic Defense dele,
/// não a Defense.</param>
/// <param name="SemHighRoll">Ataque com duas armas (livro básico, p. 69): o HR conta 0 no dano.</param>
/// <param name="SemTipo">Arcano da Espada fundido (livro básico, p. 181): o dano não tem tipo e as Affinities não contam.</param>
public sealed record ArmaDoAtaqueRequest(
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("damage")] int Dano,
    [property: JsonPropertyName("damageType")] string TipoDeDano,
    [property: JsonPropertyName("magic")] bool? Magica = null,
    [property: JsonPropertyName("noHighRoll")] bool? SemHighRoll = null,
    [property: JsonPropertyName("untyped")] bool? SemTipo = null);

/// <param name="Chave">A chave da segunda perícia.</param>
/// <param name="Rotulo">O nome dela ("Consertos Mecânicos").</param>
/// <param name="Alvo">O valor dela (0 a 999).</param>
public sealed record SegundoTesteRequest(
    string Tipo, string Chave, [property: JsonPropertyName("label")] string Rotulo, [property: JsonPropertyName("target")] int Alvo);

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
            RuleFor(r => r.Teste!.Alvo)
                .InclusiveBetween(0, NivelDeSucesso.ValorMaximo)
                .WithMessage($"O valor do teste vai de 0 a {NivelDeSucesso.ValorMaximo}.");
            RuleFor(r => r.Teste!.Segundo)
                .Must((r, segundo) => segundo is null || r.Teste!.Alvo is not null)
                .WithMessage("O teste combinado precisa do valor da primeira perícia.");
            RuleFor(r => r.Teste!.PerdaDeSanidade)
                .Must((r, perda) => perda is null || (r.Teste!.Tipo == "sanity" && r.Teste.Alvo is not null))
                .WithMessage("A perda de Sanidade só vale num teste de Sanidade com valor.")
                .Must(perda => perda is null || PerdaDeSanidade.Normalizar(perda) is not null)
                .WithMessage("A perda de Sanidade precisa ser \"sucesso/fracasso\", como 1/1d6 ou 0/1d3.");
            RuleFor(r => r.Teste!.Dificuldade)
                .Must(dificuldade => dificuldade is null || NivelDeSucesso.Dificuldades.Contains(dificuldade))
                .WithMessage("A dificuldade precisa ser \"regular\", \"hard\" ou \"extreme\".")
                .Must((r, dificuldade) => dificuldade is null || r.Teste!.Alvo is not null)
                .WithMessage("A dificuldade só vale num teste com valor.");
            RuleFor(r => r.Teste!.AlvoDeInt)
                .InclusiveBetween(0, NivelDeSucesso.ValorMaximo)
                .WithMessage($"A INT vai de 0 a {NivelDeSucesso.ValorMaximo}.")
                .Must((r, inteligencia) => inteligencia is null || r.Teste!.PerdaDeSanidade is not null)
                .WithMessage("A INT só vai junto da perda de Sanidade.");
            RuleFor(r => r.Teste!.Atributos)
                .Must((r, atributos) => (atributos is not null) == (r.Teste!.Tipo?.Trim() == CheckDoFabulaUltima.Tipo))
                .WithMessage($"Os atributos vão só (e sempre) no tipo \"{CheckDoFabulaUltima.Tipo}\".")
                .Must(atributos => atributos is null || (atributos.Count == 2 && atributos.All(a => CheckDoFabulaUltima.Atributos.Contains(a))))
                .WithMessage("O teste usa dois atributos: \"dex\", \"ins\", \"mig\" ou \"wlp\".")
                .Must((r, atributos) => atributos is null || r.Teste!.Alvo is null)
                .WithMessage("O teste do Fabula Ultima não leva o valor do d100 (target).");
            RuleFor(r => r.Teste!.DificuldadeNumerica)
                .InclusiveBetween(1, CheckDoFabulaUltima.DificuldadeMaxima)
                .WithMessage($"O nível de dificuldade vai de 1 a {CheckDoFabulaUltima.DificuldadeMaxima}.")
                .Must((r, dl) => dl is null || r.Teste!.Atributos is not null)
                .WithMessage("O nível de dificuldade só vale num teste do Fabula Ultima.");
            RuleFor(r => r.Teste!.BondComOLider)
                .InclusiveBetween(1, CheckDoFabulaUltima.ForcaMaximaDoBond)
                .WithMessage($"A força do Laço com o líder vai de 1 a {CheckDoFabulaUltima.ForcaMaximaDoBond}.")
                .Must((r, bond) => bond is null || r.Teste!.Atributos is not null)
                .WithMessage("O Laço com o líder só vale num teste do Fabula Ultima.")
                .Must((r, bond) => bond is null || r.PedidoId is not null)
                .WithMessage("O Laço com o líder só vale na resposta a um teste em grupo.");
            RuleFor(r => r.Teste!.EstudoDe)
                .Must((r, npc) => npc is null || (r.Teste!.Atributos is { Count: 2 } a && a.All(x => x == "ins")))
                .WithMessage("Estudar um NPC é um teste de AST + AST.")
                .Must((r, npc) => npc is null || r.Teste!.Chave?.Trim() == EstudoDeNpc.Chave)
                .WithMessage($"Estudar um NPC usa a chave \"{EstudoDeNpc.Chave}\".")
                .Must((r, npc) => npc is null || (r.Teste!.DificuldadeNumerica is null && r.Teste.Arma is null && r.Teste.Feitico is null && r.Teste.AlvoId is null))
                .WithMessage("Estudar um NPC é um teste aberto: sem nível de dificuldade, arma, feitiço ou alvo.");
            When(r => r.Teste!.Arma is not null, () =>
            {
                RuleFor(r => r.Teste!.Atributos)
                    .NotNull().WithMessage("A arma só vale num teste do Fabula Ultima (teste de Precisão).");
                RuleFor(r => r.Teste!.Arma!.Nome)
                    .Must(nome => !string.IsNullOrWhiteSpace(nome)).WithMessage("Informe o nome da arma.")
                    .Must(nome => nome is null || nome.Trim().Length <= CheckDoFabulaUltima.NomeTamanhoMaximo)
                    .WithMessage($"O nome da arma pode ter no máximo {CheckDoFabulaUltima.NomeTamanhoMaximo} caracteres.");
                RuleFor(r => r.Teste!.Arma!.Dano)
                    .InclusiveBetween(-CheckDoFabulaUltima.DanoMaximo, CheckDoFabulaUltima.DanoMaximo)
                    .WithMessage($"O dano da arma vai de −{CheckDoFabulaUltima.DanoMaximo} a {CheckDoFabulaUltima.DanoMaximo}.");
                RuleFor(r => r.Teste!.Arma!.TipoDeDano)
                    .Must(tipo => CheckDoFabulaUltima.TiposDeDano.Contains(tipo))
                    .WithMessage("O tipo de dano precisa ser \"physical\", \"air\", \"bolt\", \"dark\", \"earth\", \"fire\", \"ice\", \"light\" ou \"poison\".");
            });
            When(r => r.Teste!.Feitico is not null, () =>
            {
                RuleFor(r => r.Teste!.Atributos)
                    .NotNull().WithMessage("O feitiço só vale num teste do Fabula Ultima (teste de Magia).");
                RuleFor(r => r.Teste!.Arma)
                    .Null().WithMessage("O teste é de arma ou de feitiço, não dos dois.");
                RuleFor(r => r.Teste!.Feitico!.Nome)
                    .Must(nome => !string.IsNullOrWhiteSpace(nome)).WithMessage("Informe o nome do feitiço.")
                    .Must(nome => nome is null || nome.Trim().Length <= CheckDoFabulaUltima.NomeTamanhoMaximo)
                    .WithMessage($"O nome do feitiço pode ter no máximo {CheckDoFabulaUltima.NomeTamanhoMaximo} caracteres.");
                RuleFor(r => r.Teste!.Feitico!.Dano)
                    .InclusiveBetween(-CheckDoFabulaUltima.DanoMaximo, CheckDoFabulaUltima.DanoMaximo)
                    .WithMessage($"O dano do feitiço vai de −{CheckDoFabulaUltima.DanoMaximo} a {CheckDoFabulaUltima.DanoMaximo}.");
                RuleFor(r => r.Teste!.Feitico!.TipoDeDano)
                    .Must((r, tipo) => (tipo is null) == (r.Teste!.Feitico!.Dano is null))
                    .WithMessage("O tipo de dano vai junto (e só junto) do dano do feitiço.")
                    .Must(tipo => tipo is null || CheckDoFabulaUltima.TiposDeDano.Contains(tipo))
                    .WithMessage("O tipo de dano precisa ser \"physical\", \"air\", \"bolt\", \"dark\", \"earth\", \"fire\", \"ice\", \"light\" ou \"poison\".");
            });
            RuleFor(r => r.Teste!.AlvosIds)
                .Must((r, alvos) => alvos is null || r.Teste!.Feitico is not null)
                .WithMessage("Os alvos do conflito (targetIds) só valem num feitiço ofensivo.")
                .Must(alvos => alvos is null || (alvos.Count >= 1 && alvos.Count <= RegrasDosAlvos.Maximo))
                .WithMessage($"O feitiço leva de 1 a {RegrasDosAlvos.Maximo} alvos.")
                .Must(alvos => alvos is null || alvos.Distinct().Count() == alvos.Count)
                .WithMessage("O mesmo alvo veio duas vezes.")
                .Must((r, alvos) => alvos is null || r.Teste!.DificuldadeNumerica is null)
                .WithMessage("Com os alvos do conflito, a Defesa Mágica vem deles: não mande o dl.")
                .Must((r, alvos) => alvos is null || r.PedidoId is null)
                .WithMessage("Os alvos do conflito não valem na resposta a um pedido de teste.");
            RuleFor(r => r.Teste!.AlvoId)
                .Must((r, alvo) => alvo is null || r.Teste!.Arma is not null)
                .WithMessage("O alvo do conflito só vale num ataque (com a arma).")
                .Must((r, alvo) => alvo is null || r.Teste!.DificuldadeNumerica is null)
                .WithMessage("Com o alvo do conflito, a Defesa vem dele: não mande o dl.")
                .Must((r, alvo) => alvo is null || r.PedidoId is null)
                .WithMessage("O alvo do conflito não vale na resposta a um pedido de teste.");
            When(r => r.Teste!.Segundo is not null, () =>
            {
                RuleFor(r => r.Teste!.Segundo!.Tipo).CampoDoTeste("tipo");
                RuleFor(r => r.Teste!.Segundo!.Chave).CampoDoTeste("chave");
                RuleFor(r => r.Teste!.Segundo!.Rotulo)
                    .Must(rotulo => !string.IsNullOrWhiteSpace(rotulo)).WithMessage("Informe o nome da segunda perícia.")
                    .Must(rotulo => rotulo is null || rotulo.Trim().Length <= RegrasDaBandeja.RotuloDoTesteTamanhoMaximo)
                    .WithMessage($"O nome da segunda perícia pode ter no máximo {RegrasDaBandeja.RotuloDoTesteTamanhoMaximo} caracteres.");
                RuleFor(r => r.Teste!.Segundo!.Alvo)
                    .InclusiveBetween(0, NivelDeSucesso.ValorMaximo)
                    .WithMessage($"O valor da segunda perícia vai de 0 a {NivelDeSucesso.ValorMaximo}.");
            });
        });

        RuleFor(r => r.DadosDeBonus)
            .InclusiveBetween(0, FormulaDeDados.DadosDeBonusMaximos)
            .WithMessage($"Os dados de bônus vão de 0 a {FormulaDeDados.DadosDeBonusMaximos}.");

        RuleFor(r => r.DadosDePenalidade)
            .InclusiveBetween(0, FormulaDeDados.DadosDeBonusMaximos)
            .WithMessage($"Os dados de penalidade vão de 0 a {FormulaDeDados.DadosDeBonusMaximos}.");

        RuleFor(r => r.ComoForcou)
            .Must(texto => texto is null || texto.Trim().Length <= RegrasDeRolagem.ComoForcouTamanhoMaximo)
            .WithMessage($"O \"como forçou\" pode ter no máximo {RegrasDeRolagem.ComoForcouTamanhoMaximo} caracteres.")
            .Must((r, texto) => string.IsNullOrWhiteSpace(texto) || r.ForcadaDe is not null)
            .WithMessage("O \"como forçou\" só vale numa rolagem forçada.");

        RuleFor(r => r.ForcadaDe)
            .Must((r, forcada) => forcada is null || r.Teste?.Alvo is not null)
            .WithMessage("Só um teste com valor pode ser forçado.");
    }
}

/// <param name="Pontos">Quantos pontos de Sorte gastar (pelo menos 1; o resultado baixa 1 para 1, até 01).</param>
public sealed record GastarSorteRequest([property: JsonPropertyName("points")] int Pontos);

public sealed class GastarSorteRequestValidator : AbstractValidator<GastarSorteRequest>
{
    public GastarSorteRequestValidator()
    {
        RuleFor(r => r.Pontos)
            .InclusiveBetween(1, 99)
            .WithMessage("Gaste de 1 a 99 pontos de Sorte.");
    }
}

/// <param name="Trait">"identity", "theme" ou "origin".</param>
/// <param name="Nome">O texto do Trait na ficha (opcional, até 80 caracteres): aparece no histórico.</param>
/// <param name="Dados">Quais dados rolar de novo, pela posição na fórmula: [0], [1] ou [0, 1].</param>
public sealed record InvocarTraitRequest(
    [property: JsonPropertyName("trait")] string Trait,
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("dice")] IReadOnlyList<int> Dados);

public sealed class InvocarTraitRequestValidator : AbstractValidator<InvocarTraitRequest>
{
    public InvocarTraitRequestValidator()
    {
        RuleFor(r => r.Trait)
            .Must(trait => CheckDoFabulaUltima.Traits.Contains(trait))
            .WithMessage("O Traço precisa ser \"identity\", \"theme\", \"origin\" ou \"extra\" (o quarto Traço do vilão).");
        RuleFor(r => r.Nome)
            .Must(nome => nome is null || nome.Trim().Length <= CheckDoFabulaUltima.NomeTamanhoMaximo)
            .WithMessage($"O texto do Traço pode ter no máximo {CheckDoFabulaUltima.NomeTamanhoMaximo} caracteres.");
        RuleFor(r => r.Dados)
            .Must(dados => dados is { Count: 1 or 2 } && dados.All(d => d is 0 or 1) && dados.Distinct().Count() == dados.Count)
            .WithMessage("Escolha um ou os dois dados para rolar de novo: [0], [1] ou [0, 1].");
    }
}

/// <param name="Nome">Com quem é o Bond (opcional, até 80 caracteres): aparece no histórico.</param>
/// <param name="Forca">A força do Bond (1 a 3), somada ao resultado.</param>
public sealed record InvocarBondRequest(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("strength")] int Forca);

public sealed class InvocarBondRequestValidator : AbstractValidator<InvocarBondRequest>
{
    public InvocarBondRequestValidator()
    {
        RuleFor(r => r.Nome)
            .Must(nome => nome is null || nome.Trim().Length <= CheckDoFabulaUltima.NomeTamanhoMaximo)
            .WithMessage($"O nome do Laço pode ter no máximo {CheckDoFabulaUltima.NomeTamanhoMaximo} caracteres.");
        RuleFor(r => r.Forca)
            .InclusiveBetween(1, CheckDoFabulaUltima.ForcaMaximaDoBond)
            .WithMessage($"A força do Laço vai de 1 a {CheckDoFabulaUltima.ForcaMaximaDoBond}.");
    }
}

/// <param name="Escolha">Uma das Opportunities do livro (p. 41) ou "other".</param>
/// <param name="Nota">O detalhe (opcional, até 200 caracteres; obrigatório em "other"): quem ficou com o status, o
/// Clock, o Bond...</param>
public sealed record AnotarOportunidadeRequest(
    [property: JsonPropertyName("choice")] string Escolha,
    [property: JsonPropertyName("notes")] string? Nota);

public sealed class AnotarOportunidadeRequestValidator : AbstractValidator<AnotarOportunidadeRequest>
{
    public AnotarOportunidadeRequestValidator()
    {
        RuleFor(r => r.Escolha)
            .Must(escolha => CheckDoFabulaUltima.Oportunidades.Contains(escolha))
            .WithMessage("Escolha uma das Opportunities do livro ou \"other\".");
        RuleFor(r => r.Nota)
            .Must(nota => nota is null || nota.Trim().Length <= CheckDoFabulaUltima.NotaDaOportunidadeTamanhoMaximo)
            .WithMessage($"A nota pode ter no máximo {CheckDoFabulaUltima.NotaDaOportunidadeTamanhoMaximo} caracteres.");
        RuleFor(r => r.Nota)
            .Must(nota => !string.IsNullOrWhiteSpace(nota))
            .When(r => r.Escolha == "other")
            .WithMessage("Conte qual foi a reviravolta.");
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

/// <summary>
/// O teste de uma rolagem. Os campos do Call of Cthulhu só aparecem quando existem; para quem não vê os valores da
/// rolagem, só saem o tipo, a chave e se foi forçada (<see cref="SemValores"/>).
/// </summary>
/// <param name="Alvo">O valor da perícia ou característica na hora.</param>
/// <param name="Nivel">"critical", "extreme", "hard", "regular", "failure" ou "fumble" (já com a Sorte gasta).</param>
/// <param name="Segundo">Teste combinado: a segunda perícia, com o nível dela.</param>
/// <param name="Forcada">Esta rolagem forçou outra.</param>
/// <param name="ComoForcou">O que o investigador fez para forçar.</param>
/// <param name="ForcadaDe">A rolagem que esta forçou.</param>
/// <param name="ForcadaPor">A rolagem que forçou esta (não dá para forçar de novo nem gastar Sorte).</param>
/// <param name="SorteGasta">Pontos de Sorte gastos depois de rolar.</param>
/// <param name="NivelAntesDaSorte">O nível antes de gastar Sorte.</param>
/// <param name="Perda">Teste de Sanidade com a perda: quanto perdeu (e o teste de INT, se perdeu 5 ou mais).</param>
/// <param name="Atributos">Fabula Ultima: os dois atributos do Check, na ordem dos dados.</param>
/// <param name="DificuldadeNumerica">Fabula Ultima: a Difficulty Level, se houver.</param>
/// <param name="HighRoll">Fabula Ultima: o maior dos dois dados.</param>
/// <param name="Critical">Fabula Ultima: dois dados iguais, 6 ou mais.</param>
/// <param name="Fumble">Fabula Ultima: os dois dados em 1.</param>
/// <param name="Passou">Fabula Ultima, com Difficulty Level: se passou.</param>
/// <param name="BondComOLider">Fabula Ultima, Support Check de um Group Check: a força do Bond do apoio com o líder.</param>
/// <param name="Trait">Fabula Ultima: o Trait invocado para fazer esta rolagem a partir de outra.</param>
/// <param name="Bond">Fabula Ultima: o Bond invocado (a força já está no total).</param>
/// <param name="RefeitaDe">Fabula Ultima: a rolagem que esta substitui (Trait invocado).</param>
/// <param name="RefeitaPor">Fabula Ultima: a rolagem que substituiu esta.</param>
/// <param name="Oportunidade">Fabula Ultima, Critical: a Opportunity que quem rolou escolheu.</param>
public sealed record TesteDaRolagemResponse(
    string Tipo,
    string Chave,
    [property: JsonPropertyName("target"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Alvo = null,
    [property: JsonPropertyName("level"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Nivel = null,
    [property: JsonPropertyName("second"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] SegundoTesteResponse? Segundo = null,
    [property: JsonPropertyName("pushed"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? Forcada = null,
    [property: JsonPropertyName("pushNote"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? ComoForcou = null,
    [property: JsonPropertyName("pushedFrom"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? ForcadaDe = null,
    [property: JsonPropertyName("pushedBy"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? ForcadaPor = null,
    [property: JsonPropertyName("luckSpent"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? SorteGasta = null,
    [property: JsonPropertyName("levelBeforeLuck"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? NivelAntesDaSorte = null,
    [property: JsonPropertyName("sanityLoss"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] PerdaDeSanidadeResponse? Perda = null,
    [property: JsonPropertyName("difficulty"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Dificuldade = null,
    [property: JsonPropertyName("attributes"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] IReadOnlyList<string>? Atributos = null,
    [property: JsonPropertyName("dl"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? DificuldadeNumerica = null,
    [property: JsonPropertyName("highRoll"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? HighRoll = null,
    [property: JsonPropertyName("critical"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? Critical = null,
    [property: JsonPropertyName("fumble"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? Fumble = null,
    [property: JsonPropertyName("passed"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? Passou = null,
    [property: JsonPropertyName("leaderBond"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? BondComOLider = null,
    [property: JsonPropertyName("trait"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] TraitInvocadoResponse? Trait = null,
    [property: JsonPropertyName("bond"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] BondInvocadoResponse? Bond = null,
    [property: JsonPropertyName("rerolledFrom"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? RefeitaDe = null,
    [property: JsonPropertyName("rerolledBy"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] Guid? RefeitaPor = null,
    [property: JsonPropertyName("weapon"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] ArmaDoAtaqueResponse? Arma = null,
    [property: JsonPropertyName("attackTarget"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] AlvoDoAtaqueResponse? AlvoDoAtaque = null,
    [property: JsonPropertyName("spell"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] FeiticoDoCheckResponse? Feitico = null,
    [property: JsonPropertyName("spellTargets"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] IReadOnlyList<AlvoDoFeiticoResponse>? AlvosDoFeitico = null,
    [property: JsonPropertyName("opportunity"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] OportunidadeEscolhidaResponse? Oportunidade = null,
    [property: JsonPropertyName("study"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] EstudoDaRolagemResponse? Estudo = null)
{
    /// <summary>
    /// Sem o valor, o nível, a Sorte e o texto do forçar: o que sobra para quem não vê os valores.
    /// </summary>
    public TesteDaRolagemResponse SemValores() => new(
        Tipo, Chave, Forcada: Forcada, ForcadaDe: ForcadaDe, ForcadaPor: ForcadaPor, RefeitaDe: RefeitaDe, RefeitaPor: RefeitaPor);
}

/// <summary>
/// Fabula Ultima, Estudar um NPC: qual NPC e a faixa do resultado (0 = nada, 1 = 7+, 2 = 10+, 3 = 13+).
/// </summary>
/// <param name="Omnidex">Quem estudou tinha o Omnidex equipado (Atlas Techno Fantasy, p. 85): 12 ou menos vale 13.</param>
public sealed record EstudoDaRolagemResponse(
    [property: JsonPropertyName("npcId")] Guid NpcId,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("tier")] int Faixa,
    [property: JsonPropertyName("omnidex"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)] bool Omnidex = false);

/// <param name="Total">O dano: HR + <c>damage</c> (nunca abaixo de 0).</param>
/// <param name="Magica">A arma mira a Magic Defense (Quality Magical); null quando não.</param>
/// <param name="SemHighRoll">Ataque com duas armas: o total é só o <c>damage</c> (HR 0).</param>
/// <param name="SemTipo">O dano não tem tipo (Arcano da Espada): as Affinities não contam.</param>
public sealed record ArmaDoAtaqueResponse(
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("damage")] int Dano,
    [property: JsonPropertyName("damageType")] string TipoDeDano,
    [property: JsonPropertyName("total")] int Total,
    [property: JsonPropertyName("magic"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? Magica = null,
    [property: JsonPropertyName("noHighRoll"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? SemHighRoll = null,
    [property: JsonPropertyName("untyped"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? SemTipo = null);

/// <param name="Dano">O "n" (HR + n); null se o feitiço não causa dano.</param>
/// <param name="Total">O dano: HR + <c>damage</c> (nunca abaixo de 0); null sem dano.</param>
public sealed record FeiticoDoCheckResponse(
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("damage"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Dano = null,
    [property: JsonPropertyName("damageType"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? TipoDeDano = null,
    [property: JsonPropertyName("total"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Total = null);

/// <summary>
/// Um alvo do feitiço ofensivo: se foi atingido (Magic Defense igual ou menor que o total; Critical atinge todos, Fumble
/// nenhum).
/// </summary>
/// <param name="DefesaMagica">A Magic Defense usada; null se o alvo é escondido (a rolagem não a grava).</param>
public sealed record AlvoDoFeiticoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("hidden")] bool Escondida,
    [property: JsonPropertyName("magicDefense"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? DefesaMagica,
    [property: JsonPropertyName("hit")] bool Atingido);

/// <param name="Escondida">A Defense do alvo é escondida: a rolagem não a grava, só o "passou".</param>
public sealed record AlvoDoAtaqueResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("hidden")] bool Escondida);

/// <param name="Trait">"identity", "theme" ou "origin".</param>
/// <param name="Nome">O texto do Trait na hora, ou null.</param>
/// <param name="Dados">As posições dos dados rolados de novo.</param>
public sealed record TraitInvocadoResponse(
    [property: JsonPropertyName("trait")] string Trait,
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("dice")] IReadOnlyList<int> Dados);

/// <param name="Escolha">Uma das Opportunities do livro (p. 41) ou "other".</param>
/// <param name="Nota">O detalhe escrito, ou null.</param>
public sealed record OportunidadeEscolhidaResponse(
    [property: JsonPropertyName("choice")] string Escolha,
    [property: JsonPropertyName("notes")] string? Nota);

public sealed record BondInvocadoResponse(
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("strength")] int Forca);

public sealed record SegundoTesteResponse(
    string Tipo,
    string Chave,
    [property: JsonPropertyName("label")] string Rotulo,
    [property: JsonPropertyName("target")] int Alvo,
    [property: JsonPropertyName("level")] string Nivel);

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
public sealed record FichaParaRolar(Guid Id, Guid CampanhaId, Guid DonoId, Guid MestreId, string Nome, string Dados = "{}");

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
