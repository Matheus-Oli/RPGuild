using RPGuild.Application.Comum;

namespace RPGuild.Application.Clocks;

public static class ErrosDosClocks
{
    public static readonly Erro ClockNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Clock não encontrado", "O Clock não existe ou não é desta campanha.");

    public static readonly Erro SoNoFabulaUltima = new(
        TipoErro.Conflito,
        "Só no Fabula Ultima",
        "Os Clocks compartilhados são só das campanhas de Fabula Ultima.",
        new Dictionary<string, object> { ["code"] = "clocks_only_fu" });

    public static readonly Erro OrdemInvalida = new(
        TipoErro.Validacao, "Ordem inválida", "A lista precisa ter exatamente os Clocks da campanha, sem repetir nem faltar.");
}
