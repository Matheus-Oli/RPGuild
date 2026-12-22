using RPGuild.Application.Comum;

namespace RPGuild.Application.Tecnosferas;

public static class ErrosDeTecnosferas
{
    public static readonly Erro EsferaNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Tecnosfera não encontrada", "A tecnosfera não existe ou não é do baú desta campanha.");

    public static readonly Erro EsferaNaoEncontradaNaFicha = new(
        TipoErro.NaoEncontrado, "Tecnosfera não encontrada", "A ficha não tem essa tecnosfera.");

    public static readonly Erro SoODono = new(
        TipoErro.Proibido, "Só o dono da ficha", "Só o dono da ficha (ou o mestre) mexe nas tecnosferas dela.");

    public static readonly Erro FichaCheia = new(
        TipoErro.Conflito, "Tecnosferas demais", "A ficha já tem o máximo de tecnosferas.");

    public static readonly Erro BauCheio = new(
        TipoErro.Conflito, "Baú cheio", "O baú do grupo já tem tecnosferas demais.");

    public static Erro Invalida(string detalhe) => new(TipoErro.Validacao, "Tecnosfera inválida", detalhe);
}
