using RPGuild.Application.Comum;

namespace RPGuild.Application.Mapas;

public static class ErrosDoMapa
{
    public static readonly Erro FichaNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Ficha não encontrada", "A ficha não existe ou não é desta campanha.");

    public static readonly Erro AlfineteNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Alfinete não encontrado", "Esta ficha não tem alfinete no mapa.");

    public static readonly Erro SemPermissao = new(
        TipoErro.Proibido,
        "Sem permissão",
        "O jogador mexe só nos alfinetes das fichas dele. O mestre coloca os dos NPCs e move ou remove qualquer alfinete já colocado.");

    public static readonly Erro MapaIndisponivel = new(
        TipoErro.Conflito, "Mapa indisponível", "O mapa está desligado ou ainda não tem imagem.");

    public static readonly Erro ImagemForaDaPasta = new(
        TipoErro.Validacao, "Imagem inválida", "Use uma imagem enviada por você (POST /api/uploads/sign, tipo map).");
}
