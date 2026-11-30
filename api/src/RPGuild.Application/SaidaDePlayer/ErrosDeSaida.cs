using RPGuild.Application.Comum;

namespace RPGuild.Application.SaidaDePlayer;

public static class ErrosDeSaida
{
    public static readonly Erro SoOJogador = new(
        TipoErro.Proibido, "Só o jogador", "Só um jogador da campanha pode pedir para sair. O mestre continua dono dela.");

    public static readonly Erro PedidoJaPendente = new(
        TipoErro.Conflito, "Pedido já enviado", "Você já tem um pedido de saída pendente nesta campanha.");

    public static readonly Erro PedidoNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Pedido não encontrado", "O pedido de saída não existe nesta campanha.");

    public static readonly Erro PedidoNaoPendente = new(
        TipoErro.Conflito, "Pedido já respondido", "Este pedido de saída não está mais pendente.");

    public static readonly Erro SoQuemPediu = new(
        TipoErro.Proibido, "Só quem pediu", "Só o jogador que pediu pode cancelar o pedido de saída.");

    public static readonly Erro MestreNaoSai = new(
        TipoErro.Validacao, "Mestre não sai", "O mestre não pode se remover da campanha.");

    public static readonly Erro JogadorNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Jogador não encontrado", "Esse usuário não é jogador da campanha.");

    public static readonly Erro FichaDeOutro = new(
        TipoErro.Validacao, "Ficha inválida", "A lista só pode ter fichas do jogador nesta campanha.");

    public static readonly Erro FichasMudaram = new(
        TipoErro.Conflito,
        "As fichas mudaram",
        "O jogador criou ou excluiu uma ficha depois da prévia. Abra a prévia de novo e decida o que fazer com cada ficha.");
}
