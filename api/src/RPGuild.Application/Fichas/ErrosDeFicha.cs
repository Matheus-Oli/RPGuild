using RPGuild.Application.Comum;

namespace RPGuild.Application.Fichas;

public static class ErrosDeFicha
{
    public static readonly Erro FichaNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Ficha não encontrada", "A ficha não existe ou você não tem acesso a ela.");

    public static readonly Erro SoODono = new(
        TipoErro.Proibido, "Só o dono", "Só o dono da ficha pode alterá-la ou excluí-la.");

    public static readonly Erro SoOMestreFazPronta = new(
        TipoErro.Proibido, "Só o mestre", "Só o mestre da campanha cria e disponibiliza personagens prontos.");

    public static readonly Erro ProntaNaoSeExclui = new(
        TipoErro.Proibido, "Personagem pronto", "Este personagem veio do mestre. Devolva em vez de excluir.");

    public static readonly Erro ProntaEstaComJogador = new(
        TipoErro.Conflito, "Personagem em uso", "Um jogador está com este personagem. Pegue de volta antes.");

    public static readonly Erro ProntaJaEscolhida = new(
        TipoErro.Conflito, "Personagem já escolhido", "Outra pessoa escolheu este personagem antes.");

    public static readonly Erro JaTemPronta = new(
        TipoErro.Conflito, "Você já tem um personagem pronto", "Devolva o seu personagem pronto antes de escolher outro.");

    public static readonly Erro NaoEstaComJogador = new(
        TipoErro.Conflito, "Nada para devolver", "Este personagem já está com o mestre.");

    public static readonly Erro RetratoForaDaPasta = new(
        TipoErro.Validacao, "Retrato inválido", "Use uma imagem enviada por você (POST /api/uploads/sign, tipo retrato).");

    public static readonly Erro DadosGrandesDemais = new(
        TipoErro.Validacao, "Ficha grande demais", "Dados e anotações somados passam de 512 KB.");

    public static readonly Erro ConfirmacaoIncorreta = new(
        TipoErro.Validacao,
        "Confirmação incorreta",
        $"Digite o nome da ficha e a frase \"{ConfirmacaoDeExclusaoDaFicha.Frase}\" exatamente como aparecem.");

    public static readonly Erro LayoutInvalido = new(
        TipoErro.Validacao, "Layout inválido", "O layout precisa ser um objeto JSON.");

    public static readonly Erro LayoutGrandeDemais = new(
        TipoErro.Validacao, "Layout grande demais", "O layout passa de 64 KB.");

    public static readonly Erro BeneficioInvalido = new(
        TipoErro.Validacao, "Benefício inválido", "Atividade de acampamento desconhecida, ou texto grande demais.");

    public static readonly Erro FichaNaoAceitaBeneficio = new(
        TipoErro.Validacao, "Ficha sem acampamento", "Só a ficha de Fabula Ultima de um jogador recebe o benefício de uma atividade de acampamento.");

    public static readonly Erro SoOMestreNoVilao = new(
        TipoErro.Proibido, "Só o mestre", "Só o mestre da campanha faz o vilão entrar em cena.");

    public static Erro PatchInvalido(string detalhe) => new(TipoErro.Validacao, "Alteração inválida", detalhe);

    public static readonly Erro IguariaInvalida = new(
        TipoErro.Validacao, "Iguaria inválida", "A iguaria precisa de 1 a 6 efeitos (1 a 12), quem a preparou e o nível dele.");

    public static readonly Erro FichaNaoAceitaIguaria = new(
        TipoErro.Validacao, "Ficha sem iguaria", "Só a ficha de Fabula Ultima de um jogador recebe uma iguaria, até 10 de cada vez.");

    public static readonly Erro EfeitoInvalido = new(
        TipoErro.Validacao, "Efeito inválido", "O efeito precisa de quem mandou, um nome e alguma mudança (PV, PM, condição, um efeito que dura ou um texto).");

    public static readonly Erro FichaNaoAceitaEfeito = new(
        TipoErro.Validacao, "Ficha sem efeito", "Só uma ficha de Fabula Ultima recebe um efeito, até 20 esperando de cada vez.");

    public static readonly Erro ParceiroZeroInvalido = new(
        TipoErro.Validacao, "Parceiro inválido", "O parceiro precisa ser outra ficha de jogador de Fabula Ultima da mesma campanha, com Poder Zero.");

    public static readonly Erro RelogiosZeroIncompletos = new(
        TipoErro.Conflito, "Relógios incompletos", "O efeito de dupla só sai com os dois Relógios Zero cheios.");
}
