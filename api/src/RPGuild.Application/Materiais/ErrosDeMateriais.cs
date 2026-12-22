using RPGuild.Application.Comum;

namespace RPGuild.Application.Materiais;

public static class ErrosDeMateriais
{
    public static readonly Erro SoNoFabulaUltima = new(
        TipoErro.Conflito,
        "Só no Fabula Ultima",
        "Os materiais e a fabricação são só das campanhas de Fabula Ultima.",
        new Dictionary<string, object> { ["code"] = "materials_only_fu" });

    public static readonly Erro MaterialNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Material não encontrado", "O material não existe ou não é desta campanha.");

    public static readonly Erro FichaNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Ficha não encontrada", "A ficha não existe ou não é de um jogador desta campanha de Fabula Ultima.");

    public static readonly Erro PedidoNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Pedido não encontrado", "O pedido de fabricação não existe ou não é desta campanha.");

    public static readonly Erro PedidoJaDecidido = new(
        TipoErro.Conflito, "Pedido já decidido", "Este pedido de fabricação já foi aprovado, recusado ou cancelado.");

    public static readonly Erro EstoqueInsuficiente = new(
        TipoErro.Conflito, "Estoque insuficiente", "Não há essa quantidade do material no estoque da campanha.");

    public static readonly Erro MaterialInsuficienteNaFicha = new(
        TipoErro.Conflito, "Material insuficiente na ficha", "A ficha não tem mais esse material nessa quantidade.");

    public static readonly Erro FichaDeNpc = new(
        TipoErro.Validacao, "Ficha de NPC", "Materiais e fabricação são só das fichas de jogadores.");

    public static readonly Erro SoODono = new(
        TipoErro.Proibido, "Só o dono da ficha", "Só o dono da ficha pede a fabricação.");

    public static readonly Erro QuantidadeInvalida = new(
        TipoErro.Validacao, "Quantidade inválida", "Informe uma quantidade de 1 a 999.");

    public static readonly Erro LimiteDeMateriaisNaFicha = new(
        TipoErro.Conflito, "Materiais demais", "A ficha já tem o máximo de tipos de material.");

    public static readonly Erro MuitosPedidos = new(
        TipoErro.Conflito, "Pedidos demais", "Esta ficha já tem pedidos pendentes demais: espere o mestre decidir.");

    public static readonly Erro FichaGrandeDemais = new(
        TipoErro.Validacao, "Ficha grande demais", "Dados e anotações somados passam de 512 KB.");

    public static Erro PedidoInvalido(string detalhe) => new(TipoErro.Validacao, "Pedido inválido", detalhe);

    public static Erro NaoDaParaAprovar(string detalhe) => new(TipoErro.Conflito, "Não dá para aprovar", detalhe);
}
