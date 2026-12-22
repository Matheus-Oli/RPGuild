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

    public static readonly string[] TiposDeTeste = ["skill", "ability", "saving_throw", "initiative", "luck", "sanity", CheckDoFabulaUltima.Tipo, TipoLivre];

    /// <summary>
    /// Dados livres pedidos pelo mestre, em qualquer sistema: a chave do teste é a própria fórmula ("2d6+3").
    /// </summary>
    public const string TipoLivre = "free";

    /// <summary>
    /// A chave de um pedido de dados livres: a fórmula sem espaços e em minúsculas, ou null se ela não vale ou não tem dado.
    /// </summary>
    public static string? FormulaLivre(string? chave) =>
        chave is not null && FormulaDeDados.Interpretar(chave, ModoDaRolagem.Normal) is { Sucesso: true, Valor: { } formula }
            && formula.Final.Contains('d')
                ? formula.Final
                : null;

    /// <summary>
    /// Call of Cthulhu: o papel do lado chamado no teste oposto de combate.
    /// </summary>
    public static readonly string[] PapeisNoCombate = ["attacker", "defender"];

    public static string Texto(this ModoDaBandeja modo) => modo switch
    {
        ModoDaBandeja.SoQuandoPedido => "only_on_request",
        ModoDaBandeja.Pausada => "paused",
        _ => "free",
    };

    /// <summary>
    /// "free", "only_on_request" ou "paused" (exatos); qualquer outro texto dá null.
    /// </summary>
    public static ModoDaBandeja? Modo(string? texto) => texto switch
    {
        "free" => ModoDaBandeja.Livre,
        "only_on_request" => ModoDaBandeja.SoQuandoPedido,
        "paused" => ModoDaBandeja.Pausada,
        _ => null,
    };

    public static string Texto(this StatusDoPedido status) => status == StatusDoPedido.Aberto ? "open" : "closed";

    public static StatusDoPedido? Status(string? texto) => texto switch
    {
        "open" => StatusDoPedido.Aberto,
        "closed" => StatusDoPedido.Encerrado,
        _ => null,
    };
}

/// <summary>
/// Os erros da bandeja e do pedido de teste. Os 409, 400 e 429 do POST /rolls levam o motivo na extensão "code".
/// </summary>
public static class ErrosDaBandeja
{
    public static readonly Erro BandejaPausada = ComCodigo(
        TipoErro.Conflito, "Bandeja pausada", "O mestre pausou a bandeja: só dá para responder a um pedido de teste.", "tray_paused");

    public static readonly Erro ForaDoPedido = ComCodigo(
        TipoErro.Conflito, "Fora do pedido", "Agora só dá para rolar o teste que o mestre pediu.", "not_requested");

    public static readonly Erro PedidoNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Pedido não encontrado", "O pedido de teste não existe nesta campanha.");

    public static readonly Erro PedidoJaAberto = new(
        TipoErro.Conflito, "Já existe um pedido aberto", "Encerre o pedido de teste aberto antes de fazer outro.");

    public static readonly Erro PedidoEncerrado = ComCodigo(
        TipoErro.Conflito, "Pedido encerrado", "Este pedido de teste já foi encerrado.", "roll_request_closed");

    public static readonly Erro NaoChamado = ComCodigo(
        TipoErro.Conflito, "Fora do pedido", "Você não foi chamado neste pedido de teste.", "not_targeted");

    public static readonly Erro JaRolou = ComCodigo(
        TipoErro.Conflito, "Já rolou", "Você já respondeu a este pedido de teste.", "already_rolled");

    public static readonly Erro PedidoSemFicha = ComCodigo(
        TipoErro.Validacao, "Falta a ficha", "Para responder ao pedido, role com uma ficha sua (characterId).", "character_required");

    public static readonly Erro TesteDiferente = ComCodigo(
        TipoErro.Validacao, "Teste diferente", "A rolagem precisa ser do teste pedido (mesmo tipo e chave).", "check_mismatch");

    public static readonly Erro LiderEspera = ComCodigo(
        TipoErro.Conflito, "Espere os apoios", "No teste em grupo, o líder rola depois de todos os apoios.", "leader_waits");

    public static readonly Erro PedidoSoPublica = ComCodigo(
        TipoErro.Validacao, "Resposta ao pedido", "A resposta a um pedido de teste não pode ser a oculta do mestre.", "roll_request_must_be_public");

    public static Erro Espere(int segundos) => new(
        TipoErro.MuitasRequisicoes,
        "Aguarde",
        $"Espere {segundos} s para rolar de novo na bandeja.",
        new Dictionary<string, object> { ["code"] = "retry_later", ["retryAfterSeconds"] = segundos });

    /// <param name="recusados">{userId, reason} de cada chamado que não é jogador da campanha.</param>
    public static Erro ChamadosInvalidos(IReadOnlyList<ChamadoRecusado> recusados) => new(
        TipoErro.Validacao,
        "Chamados inválidos",
        "Só jogadores da campanha podem ser chamados num pedido de teste.",
        new Dictionary<string, object> { ["rejected"] = recusados });

    private static Erro ComCodigo(TipoErro tipo, string titulo, string detalhe, string codigo) =>
        new(tipo, titulo, detalhe, new Dictionary<string, object> { ["code"] = codigo });
}

/// <param name="Motivo">"not_player".</param>
public sealed record ChamadoRecusado(Guid UserId, string Motivo);
