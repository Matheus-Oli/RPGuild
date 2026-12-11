namespace RPGuild.Domain.Rolagens;

public enum StatusDoPedido
{
    Aberto,
    Encerrado,
}

/// <summary>
/// Pedido de teste do mestre para alguns jogadores ("O mestre pediu: Percepção"). Só um aberto por campanha. Fecha
/// sozinho quando todos os chamados rolam, ou quando o mestre encerra. <see cref="Teste"/> é o JSON {type, key, label},
/// guardado como texto do JSONB.
/// </summary>
public sealed class PedidoDeTeste
{
    private readonly List<ChamadoDoPedido> chamados = [];

    private PedidoDeTeste()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public Guid CriadoPor { get; private set; }

    public string Teste { get; private set; } = "{}";

    /// <summary>
    /// A classe de dificuldade, que só o mestre vê; ou null.
    /// </summary>
    public int? Cd { get; private set; }

    /// <summary>
    /// Teste cego: as respostas saem cegas para o mestre (só quem rolou vê o valor, até revelar).
    /// </summary>
    public bool Cego { get; private set; }

    public StatusDoPedido Status { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? EncerradoEm { get; private set; }

    public IReadOnlyList<ChamadoDoPedido> Chamados => chamados;

    public bool Aberto => Status == StatusDoPedido.Aberto;

    public static PedidoDeTeste Criar(
        Guid campanhaId,
        Guid mestreId,
        string teste,
        int? cd,
        IEnumerable<Guid> chamados,
        DateTimeOffset agora,
        bool cego = false)
    {
        var pedido = new PedidoDeTeste
        {
            Id = Guid.CreateVersion7(agora),
            CampaignId = campanhaId,
            CriadoPor = mestreId,
            Teste = teste,
            Cd = cd,
            Cego = cego,
            Status = StatusDoPedido.Aberto,
            CreatedAt = agora,
        };
        pedido.chamados.AddRange(chamados.Distinct().Select(userId => new ChamadoDoPedido(pedido.Id, userId)));
        return pedido;
    }

    /// <summary>
    /// Grava a rolagem do chamado. Quando todos os chamados rolaram, o pedido encerra.
    /// </summary>
    public void Responder(Guid userId, Guid rolagemId, DateTimeOffset agora)
    {
        chamados.Single(c => c.UserId == userId).Responder(rolagemId);
        EncerrarSeTodosRolaram(agora);
    }

    /// <summary>
    /// Call of Cthulhu: o chamado forçou o teste com que respondeu, e a forçada passa a ser a resposta dele (também com o
    /// pedido já encerrado). Se ele não respondeu com <paramref name="antiga"/>, nada muda.
    /// </summary>
    public void TrocarResposta(Guid userId, Guid antiga, Guid nova) =>
        chamados.FirstOrDefault(c => c.UserId == userId && c.RollId == antiga)?.Responder(nova);

    /// <summary>
    /// O jogador saiu da campanha: deixa de ser chamado. Se não sobrar ninguém, ou se todos os que sobraram já rolaram, o
    /// pedido encerra. Devolve se o jogador era chamado.
    /// </summary>
    public bool TirarChamado(Guid userId, DateTimeOffset agora)
    {
        if (chamados.RemoveAll(c => c.UserId == userId) == 0)
        {
            return false;
        }

        EncerrarSeTodosRolaram(agora);
        return true;
    }

    /// <summary>
    /// Devolve se encerrou agora (false se já estava encerrado).
    /// </summary>
    public bool Encerrar(DateTimeOffset agora)
    {
        if (!Aberto)
        {
            return false;
        }

        Status = StatusDoPedido.Encerrado;
        EncerradoEm = agora;
        return true;
    }

    private void EncerrarSeTodosRolaram(DateTimeOffset agora)
    {
        if (chamados.All(c => c.RollId is not null))
        {
            Encerrar(agora);
        }
    }
}

/// <summary>
/// Um jogador chamado no pedido e a rolagem com que ele respondeu (null enquanto não rolou).
/// </summary>
public sealed class ChamadoDoPedido
{
    private ChamadoDoPedido()
    {
    }

    public ChamadoDoPedido(Guid requestId, Guid userId)
    {
        RequestId = requestId;
        UserId = userId;
    }

    public Guid RequestId { get; private set; }

    public Guid UserId { get; private set; }

    public Guid? RollId { get; private set; }

    public bool Rolou => RollId is not null;

    internal void Responder(Guid rolagemId) => RollId = rolagemId;
}
