using RPGuild.Application.Comum;

namespace RPGuild.Application.Clocks;

public static class ErrosDosClocks
{
    public static readonly Erro ClockNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Relógio não encontrado", "O relógio não existe ou não é desta campanha.");

    public static readonly Erro SoNoFabulaUltima = new(
        TipoErro.Conflito,
        "Só no Fabula Ultima",
        "Os relógios compartilhados são só das campanhas de Fabula Ultima.",
        new Dictionary<string, object> { ["code"] = "clocks_only_fu" });

    public static readonly Erro OrdemInvalida = new(
        TipoErro.Validacao, "Ordem inválida", "A lista precisa ter exatamente os relógios da campanha, sem repetir nem faltar.");
}
