namespace RPGuild.Domain.Rolagens;

public enum OrigemDaRolagem
{
    Ficha,
    Bandeja,
}

public enum ModoDaRolagem
{
    Normal,
    Vantagem,
    Desvantagem,
}

public enum VisibilidadeDaRolagem
{
    Publica,

    /// <summary>
    /// A rolagem oculta do mestre: só ele vê os valores.
    /// </summary>
    OcultaMestre,

    /// <summary>
    /// Escondida pelo jogador que rolou: ele e o mestre veem os valores; a mesa vê só que ele rolou.
    /// </summary>
    Escondida,

    /// <summary>
    /// Cega para o mestre: a resposta a um pedido de teste cego. Só quem rolou vê os valores, nem o mestre.
    /// </summary>
    CegaMestre,
}

/// <summary>
/// O modo da bandeja da campanha. O mestre nunca é barrado por ele.
/// </summary>
public enum ModoDaBandeja
{
    /// <summary>
    /// Todos rolam quando quiserem.
    /// </summary>
    Livre,

    /// <summary>
    /// O jogador só rola o teste que o mestre pediu.
    /// </summary>
    SoQuandoPedido,

    /// <summary>
    /// Ninguém rola, fora quem responde a um pedido aberto.
    /// </summary>
    Pausada,
}

/// <summary>
/// Uma rolagem de dados numa campanha, sorteada no servidor. Ninguém edita nem apaga: só a limpeza automática de 7 dias.
/// <see cref="Resultados"/> e <see cref="Teste"/> são JSON guardados como texto do JSONB.
/// </summary>
public sealed class Rolagem
{
    private Rolagem()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    /// <summary>
    /// Quem rolou.
    /// </summary>
    public Guid UserId { get; private set; }

    /// <summary>
    /// A ficha usada; null na rolagem livre (ou se a ficha foi excluída depois).
    /// </summary>
    public Guid? CharacterId { get; private set; }

    /// <summary>
    /// O nome da ficha na hora da rolagem; null na rolagem livre.
    /// </summary>
    public string? PersonagemNome { get; private set; }

    public OrigemDaRolagem Origem { get; private set; }

    public string? Descricao { get; private set; }

    /// <summary>
    /// A fórmula como foi enviada.
    /// </summary>
    public string Formula { get; private set; } = string.Empty;

    /// <summary>
    /// A fórmula como foi rolada: sem espaços, em minúsculas, já com a vantagem ou a desvantagem aplicada.
    /// </summary>
    public string FormulaFinal { get; private set; } = string.Empty;

    public ModoDaRolagem Modo { get; private set; }

    public VisibilidadeDaRolagem Visibilidade { get; private set; }

    /// <summary>
    /// O teste pedido ({type, key}), ou null.
    /// </summary>
    public string? Teste { get; private set; }

    /// <summary>
    /// O pedido de teste que esta rolagem responde, ou null.
    /// </summary>
    public Guid? PedidoId { get; private set; }

    public string Resultados { get; private set; } = "[]";

    public int Total { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    /// <summary>
    /// Quando quem rolou revelou os valores para a mesa; null se não revelou (ou se é pública).
    /// </summary>
    public DateTimeOffset? ReveladaEm { get; private set; }

    public bool Revelada => ReveladaEm is not null;

    /// <summary>
    /// Mostra os valores para todos. Não tem volta. Devolve false se a rolagem é pública ou já foi revelada.
    /// </summary>
    public bool Revelar(DateTimeOffset agora)
    {
        if (Visibilidade == VisibilidadeDaRolagem.Publica || Revelada)
        {
            return false;
        }

        ReveladaEm = agora;
        return true;
    }

    /// <summary>
    /// Troca o JSON do teste (Call of Cthulhu: a Sorte gasta depois de rolar, ou a marca de que outra rolagem forçou
    /// esta). O resultado dos dados nunca muda.
    /// </summary>
    public void TrocarTeste(string teste) => Teste = teste;

    /// <summary>
    /// Fabula Ultima: soma ao total a força do Bond invocado depois de rolar. Os dados ficam como saíram.
    /// </summary>
    public void SomarAoTotal(int pontos) => Total += pontos;

    public static Rolagem Criar(
        Guid campanhaId,
        Guid userId,
        Guid? fichaId,
        string? personagemNome,
        OrigemDaRolagem origem,
        string? descricao,
        string formula,
        string formulaFinal,
        ModoDaRolagem modo,
        VisibilidadeDaRolagem visibilidade,
        string? teste,
        Guid? pedidoId,
        string resultados,
        int total,
        DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        UserId = userId,
        CharacterId = fichaId,
        PersonagemNome = personagemNome,
        Origem = origem,
        Descricao = descricao,
        Formula = formula,
        FormulaFinal = formulaFinal,
        Modo = modo,
        Visibilidade = visibilidade,
        Teste = teste,
        PedidoId = pedidoId,
        Resultados = resultados,
        Total = total,
        CreatedAt = agora,
    };
}
