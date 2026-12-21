using System.Text.Encodings.Web;
using System.Text.Json;
using RPGuild.Application.Comum;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

public static class RegrasDeRolagem
{
    public const int DescricaoTamanhoMaximo = 120;
    public const int TesteCampoTamanhoMaximo = 50;
    public const int ComoForcouTamanhoMaximo = 200;

    /// <summary>
    /// Os testes do Call of Cthulhu que não se forçam nem aceitam Sorte gasta.
    /// </summary>
    public static readonly string[] TestesSemForcarNemSorte = ["luck", "sanity"];

    /// <summary>
    /// Os que não se forçam: os de cima e os ataques (testes de combate não se forçam; Sorte pode).
    /// </summary>
    public static readonly string[] TestesSemForcar = ["luck", "sanity", "attack"];

    /// <summary>
    /// Toda rolagem fica 7 dias: as listas só mostram esse período, e a limpeza diária apaga o resto.
    /// </summary>
    public static readonly TimeSpan Retencao = TimeSpan.FromDays(7);

    public const string Secreta = "secret";

    /// <summary>
    /// JSON com os nomes do contrato (<see cref="GlossarioDoContrato"/>), sem escapar acentos: é assim que resultados e
    /// teste são gravados e devolvidos.
    /// </summary>
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        PropertyNamingPolicy = GlossarioDoContrato.Instancia,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
    };

    public static string Texto(this OrigemDaRolagem origem) => origem switch
    {
        OrigemDaRolagem.Ficha => "character",
        _ => "tray",
    };

    public static string Texto(this ModoDaRolagem modo) => modo switch
    {
        ModoDaRolagem.Vantagem => "advantage",
        ModoDaRolagem.Desvantagem => "disadvantage",
        _ => "normal",
    };

    public static string Texto(this VisibilidadeDaRolagem visibilidade) => visibilidade switch
    {
        VisibilidadeDaRolagem.OcultaMestre => "gm_hidden",
        VisibilidadeDaRolagem.Escondida => "hidden",
        VisibilidadeDaRolagem.CegaMestre => "gm_blind",
        _ => "public",
    };

    /// <summary>
    /// "character" ou "tray" (exatos); qualquer outro texto dá null.
    /// </summary>
    public static OrigemDaRolagem? Origem(string? texto) => texto switch
    {
        "character" => OrigemDaRolagem.Ficha,
        "tray" => OrigemDaRolagem.Bandeja,
        _ => null,
    };

    public static ModoDaRolagem? Modo(string? texto) => texto switch
    {
        "normal" => ModoDaRolagem.Normal,
        "advantage" => ModoDaRolagem.Vantagem,
        "disadvantage" => ModoDaRolagem.Desvantagem,
        _ => null,
    };

    public static VisibilidadeDaRolagem? Visibilidade(string? texto) => texto switch
    {
        "public" => VisibilidadeDaRolagem.Publica,
        "gm_hidden" => VisibilidadeDaRolagem.OcultaMestre,
        "hidden" => VisibilidadeDaRolagem.Escondida,
        "gm_blind" => VisibilidadeDaRolagem.CegaMestre,
        _ => null,
    };
}

public static class ErrosDeRolagem
{
    public static readonly Erro SoComAsSuasFichas = new(
        TipoErro.Proibido, "Ficha de outra pessoa", "Você só pode rolar com as suas fichas.");

    public static readonly Erro OcultaSoDoMestre = new(
        TipoErro.Proibido, "Só o mestre", "Só o mestre pode fazer uma rolagem oculta.");

    public static readonly Erro EscondidaDesligada = new(
        TipoErro.Proibido, "Rolagens escondidas desligadas", "O mestre desligou as rolagens escondidas nesta campanha.");

    public static readonly Erro FichaDoAlvoForaDaCampanha = new(
        TipoErro.Validacao, "Ficha do alvo", "A ficha de um alvo do conflito precisa ser desta campanha.");

    public static readonly Erro NaoEncontrada = new(
        TipoErro.NaoEncontrado, "Rolagem não encontrada", "A rolagem não existe nesta campanha (ou já passou dos 7 dias).");

    public static readonly Erro SoQuemRolouRevela = new(
        TipoErro.Proibido, "Só quem rolou", "Só quem rolou pode revelar o resultado.");

    public static readonly Erro NadaARevelar = new(
        TipoErro.Conflito, "Nada a revelar", "Esta rolagem é pública ou já foi revelada.");

    public static readonly Erro OcultaSoNaBandeja = new(
        TipoErro.Validacao, "Rolagem oculta só na bandeja", "A rolagem oculta só pode ser feita pela bandeja (origem \"tray\").");

    public static readonly Erro AlvoSoNoD100 = ComCodigo(
        TipoErro.Validacao,
        "Valor do teste",
        "O valor do teste (target) só vale numa rolagem de um 1d100 sozinho, com ou sem dados de bônus e de penalidade.",
        "target_needs_d100");

    /// <summary>
    /// A rolagem não pode ser forçada (o motivo vai no detalhe).
    /// </summary>
    public static Erro NaoDaParaForcar(string motivo) => ComCodigo(TipoErro.Conflito, "Não dá para forçar", motivo, "cannot_push");

    /// <summary>
    /// Não dá para gastar Sorte nesta rolagem (o motivo vai no detalhe).
    /// </summary>
    public static Erro NaoDaParaGastarSorte(string motivo) =>
        ComCodigo(TipoErro.Conflito, "Não dá para gastar Sorte", motivo, "cannot_spend_luck");

    public static readonly Erro FormulaDoCheck = ComCodigo(
        TipoErro.Validacao,
        "Fórmula do teste",
        "O teste do Fabula Ultima rola exatamente dois dados de atributo (d6 a d12), com ou sem modificador, como 1d8+1d10+2.",
        "fu_check_formula");

    public static readonly Erro NpcNaoEstudavel = ComCodigo(
        TipoErro.Validacao,
        "NPC não pode ser estudado",
        "A ficha não é de um NPC do mestre que esteja em cena. Peça ao mestre para deixá-lo em cena.",
        "npc_not_studyable");

    public static readonly Erro AlvoNaoEncontrado = ComCodigo(
        TipoErro.Validacao,
        "Alvo não encontrado",
        "O alvo não está entre os alvos do conflito da bandeja. Atualize a lista ou digite a Defesa.",
        "target_not_found");

    public static readonly Erro AlvoSemDefesaMagica = ComCodigo(
        TipoErro.Validacao,
        "Alvo sem Defesa Mágica",
        "A arma mira a Defesa Mágica, e o mestre não cadastrou a Defesa Mágica deste alvo. Peça ao mestre ou digite a Defesa Mágica.",
        "target_without_magic_defense");

    /// <summary>
    /// Fabula Ultima: não dá para invocar o Trait ou o Bond nesta rolagem (o motivo vai no detalhe).
    /// </summary>
    public static Erro NaoDaParaInvocar(string motivo) => ComCodigo(TipoErro.Conflito, "Não dá para invocar", motivo, "cannot_invoke");

    /// <summary>
    /// Fabula Ultima: não dá para anotar a Opportunity nesta rolagem (o motivo vai no detalhe).
    /// </summary>
    public static Erro NaoDaParaAnotarOportunidade(string motivo) =>
        ComCodigo(TipoErro.Conflito, "Não dá para anotar a oportunidade", motivo, "cannot_choose_opportunity");

    /// <param name="posicao">1 = primeiro caractere da fórmula enviada; o tamanho dela + 1 = o fim.</param>
    public static Erro Formula(int posicao, string motivo) => new(
        TipoErro.Validacao,
        "Fórmula inválida",
        $"{motivo} (posição {posicao})",
        new Dictionary<string, object> { ["position"] = posicao, ["reason"] = motivo });

    private static Erro ComCodigo(TipoErro tipo, string titulo, string detalhe, string codigo) =>
        new(tipo, titulo, detalhe, new Dictionary<string, object> { ["code"] = codigo });
}
