using RPGuild.Application.Comum;

namespace RPGuild.Application.Veiculos;

public static class ErrosDeVeiculos
{
    public static readonly Erro SoNoFabulaUltima = new(
        TipoErro.Conflito,
        "Só no Fabula Ultima",
        "O Veículo de Grupo é só das campanhas de Fabula Ultima.",
        new Dictionary<string, object> { ["code"] = "materials_only_fu" });

    public static readonly Erro VeiculoNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Veículo não encontrado", "O veículo não existe ou não é desta campanha.");

    public static readonly Erro FichaNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Ficha não encontrada", "A ficha não existe ou não é de um jogador desta campanha.");

    public static readonly Erro SoODono = new(
        TipoErro.Proibido, "Só o dono da ficha", "Só o dono da ficha (ou o mestre) declara o papel dela na batalha.");

    public static readonly Erro VeiculosDemais = new(
        TipoErro.Conflito, "Veículos demais", "A campanha já tem o máximo de veículos de grupo.");

    public static readonly Erro ForaDoModoVeiculo = new(
        TipoErro.Conflito, "Fora do modo veículo", "O mestre precisa ligar o modo veículo deste veículo primeiro.");

    public static Erro Invalido(string detalhe) => new(TipoErro.Validacao, "Veículo inválido", detalhe);
}
