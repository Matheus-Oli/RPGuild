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

    public static readonly Erro NaoEncontrada = new(
        TipoErro.NaoEncontrado, "Rolagem não encontrada", "A rolagem não existe nesta campanha (ou já passou dos 7 dias).");

    public static readonly Erro SoQuemRolouRevela = new(
        TipoErro.Proibido, "Só quem rolou", "Só quem rolou pode revelar o resultado.");

    public static readonly Erro NadaARevelar = new(
        TipoErro.Conflito, "Nada a revelar", "Esta rolagem é pública ou já foi revelada.");

    public static readonly Erro OcultaSoNaBandeja = new(
        TipoErro.Validacao, "Rolagem oculta só na bandeja", "A rolagem oculta só pode ser feita pela bandeja (origem \"tray\").");

    /// <param name="posicao">1 = primeiro caractere da fórmula enviada; o tamanho dela + 1 = o fim.</param>
    public static Erro Formula(int posicao, string motivo) => new(
        TipoErro.Validacao,
        "Fórmula inválida",
        $"{motivo} (posição {posicao})",
        new Dictionary<string, object> { ["position"] = posicao, ["reason"] = motivo });
}
