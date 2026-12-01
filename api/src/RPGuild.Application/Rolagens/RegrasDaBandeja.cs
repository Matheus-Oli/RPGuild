using RPGuild.Application.Comum;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

public static class RegrasDaBandeja
{
    /// <summary>
    /// Espera entre duas rolagens de bandeja da mesma pessoa na campanha (vale também para o mestre).
    /// </summary>
    public static readonly TimeSpan Espera = TimeSpan.FromSeconds(4);

    public const int ChaveDoTesteTamanhoMaximo = 50;
    public const int RotuloDoTesteTamanhoMaximo = 80;
    public const int CdMinima = 1;
    public const int CdMaxima = 99;

    public static readonly string[] TiposDeTeste = ["pericia", "atributo", "salvaguarda", "iniciativa"];

    public static string Texto(this ModoDaBandeja modo) => modo switch
    {
        ModoDaBandeja.SoQuandoPedido => "so_quando_pedido",
        ModoDaBandeja.Pausada => "pausada",
        _ => "livre",
    };

    /// <summary>
    /// "livre", "so_quando_pedido" ou "pausada" (exatos); qualquer outro texto dá null.
    /// </summary>
    public static ModoDaBandeja? Modo(string? texto) => texto switch
    {
        "livre" => ModoDaBandeja.Livre,
        "so_quando_pedido" => ModoDaBandeja.SoQuandoPedido,
        "pausada" => ModoDaBandeja.Pausada,
        _ => null,
    };

    public static string Texto(this StatusDoPedido status) => status == StatusDoPedido.Aberto ? "aberto" : "encerrado";

    public static StatusDoPedido? Status(string? texto) => texto switch
    {
        "aberto" => StatusDoPedido.Aberto,
        "encerrado" => StatusDoPedido.Encerrado,
        _ => null,
    };
}

/// <summary>
/// Os erros da bandeja e do pedido de teste. Os 409, 400 e 429 do POST /rolls levam o motivo na extensão "codigo".
/// </summary>
public static class ErrosDaBandeja
{
    public static readonly Erro BandejaPausada = ComCodigo(
        TipoErro.Conflito, "Bandeja pausada", "O mestre pausou a bandeja: só dá para responder a um pedido de teste.", "bandeja_pausada");

    public static readonly Erro ForaDoPedido = ComCodigo(
        TipoErro.Conflito, "Fora do pedido", "Agora só dá para rolar o teste que o mestre pediu.", "fora_do_pedido");

    public static readonly Erro PedidoNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Pedido não encontrado", "O pedido de teste não existe nesta campanha.");

    public static readonly Erro PedidoJaAberto = new(
        TipoErro.Conflito, "Já existe um pedido aberto", "Encerre o pedido de teste aberto antes de fazer outro.");

    public static readonly Erro PedidoEncerrado = ComCodigo(
        TipoErro.Conflito, "Pedido encerrado", "Este pedido de teste já foi encerrado.", "pedido_encerrado");

    public static readonly Erro NaoChamado = ComCodigo(
        TipoErro.Conflito, "Fora do pedido", "Você não foi chamado neste pedido de teste.", "nao_chamado");

    public static readonly Erro JaRolou = ComCodigo(
        TipoErro.Conflito, "Já rolou", "Você já respondeu a este pedido de teste.", "ja_rolou");

    public static readonly Erro PedidoSemFicha = ComCodigo(
        TipoErro.Validacao, "Falta a ficha", "Para responder ao pedido, role com uma ficha sua (characterId).", "pedido_sem_ficha");

    public static readonly Erro TesteDiferente = ComCodigo(
        TipoErro.Validacao, "Teste diferente", "A rolagem precisa ser do teste pedido (mesmo tipo e chave).", "teste_diferente");

    public static readonly Erro PedidoSoPublica = ComCodigo(
        TipoErro.Validacao, "Resposta pública", "A resposta a um pedido de teste é sempre pública.", "pedido_publica");

    public static Erro Espere(int segundos) => new(
        TipoErro.MuitasRequisicoes,
        "Aguarde",
        $"Espere {segundos} s para rolar de novo na bandeja.",
        new Dictionary<string, object> { ["codigo"] = "aguarde", ["aguardeSegundos"] = segundos });

    /// <param name="recusados">{userId, motivo} de cada chamado que não é jogador da campanha.</param>
    public static Erro ChamadosInvalidos(IReadOnlyList<ChamadoRecusado> recusados) => new(
        TipoErro.Validacao,
        "Chamados inválidos",
        "Só jogadores da campanha podem ser chamados num pedido de teste.",
        new Dictionary<string, object> { ["recusados"] = recusados });

    private static Erro ComCodigo(TipoErro tipo, string titulo, string detalhe, string codigo) =>
        new(tipo, titulo, detalhe, new Dictionary<string, object> { ["codigo"] = codigo });
}

/// <param name="Motivo">"nao_e_jogador".</param>
public sealed record ChamadoRecusado(Guid UserId, string Motivo);
