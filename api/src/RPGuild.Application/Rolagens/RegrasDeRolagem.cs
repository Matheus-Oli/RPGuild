using System.Text.Encodings.Web;
using System.Text.Json;
using RPGuild.Application.Comum;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

public static class RegrasDeRolagem
{
    public const int DescricaoTamanhoMaximo = 120;
    public const int TesteCampoTamanhoMaximo = 50;

    /// <summary>
    /// Toda rolagem fica 7 dias: as listas só mostram esse período, e a limpeza diária apaga o resto.
    /// </summary>
    public static readonly TimeSpan Retencao = TimeSpan.FromDays(7);

    public const string Secreta = "secreta";

    /// <summary>
    /// JSON em camelCase, sem escapar acentos: é assim que resultados e teste são gravados.
    /// </summary>
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
    };

    public static string Texto(this OrigemDaRolagem origem) => origem switch
    {
        OrigemDaRolagem.Ficha => "ficha",
        _ => "bandeja",
    };

    public static string Texto(this ModoDaRolagem modo) => modo switch
    {
        ModoDaRolagem.Vantagem => "vantagem",
        ModoDaRolagem.Desvantagem => "desvantagem",
        _ => "normal",
    };

    public static string Texto(this VisibilidadeDaRolagem visibilidade) => visibilidade switch
    {
        VisibilidadeDaRolagem.OcultaMestre => "oculta_mestre",
        _ => "publica",
    };

    /// <summary>
    /// "ficha" ou "bandeja" (exatos); qualquer outro texto dá null.
    /// </summary>
    public static OrigemDaRolagem? Origem(string? texto) => texto switch
    {
        "ficha" => OrigemDaRolagem.Ficha,
        "bandeja" => OrigemDaRolagem.Bandeja,
        _ => null,
    };

    public static ModoDaRolagem? Modo(string? texto) => texto switch
    {
        "normal" => ModoDaRolagem.Normal,
        "vantagem" => ModoDaRolagem.Vantagem,
        "desvantagem" => ModoDaRolagem.Desvantagem,
        _ => null,
    };

    public static VisibilidadeDaRolagem? Visibilidade(string? texto) => texto switch
    {
        "publica" => VisibilidadeDaRolagem.Publica,
        "oculta_mestre" => VisibilidadeDaRolagem.OcultaMestre,
        _ => null,
    };
}

public static class ErrosDeRolagem
{
    public static readonly Erro SoComAsSuasFichas = new(
        TipoErro.Proibido, "Ficha de outra pessoa", "Você só pode rolar com as suas fichas.");

    public static readonly Erro OcultaSoDoMestre = new(
        TipoErro.Proibido, "Só o mestre", "Só o mestre pode fazer uma rolagem oculta.");

    public static readonly Erro OcultaSoNaBandeja = new(
        TipoErro.Validacao, "Rolagem oculta só na bandeja", "A rolagem oculta só pode ser feita pela bandeja (origem \"bandeja\").");

    /// <param name="posicao">1 = primeiro caractere da fórmula enviada; o tamanho dela + 1 = o fim.</param>
    public static Erro Formula(int posicao, string motivo) => new(
        TipoErro.Validacao,
        "Fórmula inválida",
        $"{motivo} (posição {posicao})",
        new Dictionary<string, object> { ["posicao"] = posicao, ["motivo"] = motivo });
}
