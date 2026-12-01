using System.Collections.Concurrent;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Quais conexões de cada usuário entraram nos grupos de cada campanha, para a API conseguir tirá-las de lá (o SignalR
/// não lista os membros de um grupo). Em memória: a API roda numa VM só, sem backplane, e um reinício derruba as
/// conexões junto. Preenchido pelo <see cref="CampaignHub"/> (JoinCampaign, LeaveCampaign e desconexão).
/// </summary>
public sealed class ConexoesNaCampanha
{
    private readonly ConcurrentDictionary<(Guid CampanhaId, Guid UserId), ConcurrentDictionary<string, byte>> porMembro = new();
    private readonly ConcurrentDictionary<string, ConcurrentDictionary<(Guid CampanhaId, Guid UserId), byte>> porConexao = new();

    public void Entrou(Guid campanhaId, Guid userId, string connectionId)
    {
        porMembro.GetOrAdd((campanhaId, userId), _ => new())[connectionId] = 0;
        porConexao.GetOrAdd(connectionId, _ => new())[(campanhaId, userId)] = 0;
    }

    public void Saiu(Guid campanhaId, Guid userId, string connectionId)
    {
        if (porMembro.TryGetValue((campanhaId, userId), out var conexoes))
        {
            conexoes.TryRemove(connectionId, out _);
        }

        if (porConexao.TryGetValue(connectionId, out var campanhas))
        {
            campanhas.TryRemove((campanhaId, userId), out _);
        }
    }

    /// <summary>
    /// A conexão caiu: ela sai de todas as campanhas.
    /// </summary>
    public void Desconectou(string connectionId)
    {
        if (!porConexao.TryRemove(connectionId, out var campanhas))
        {
            return;
        }

        foreach (var membro in campanhas.Keys)
        {
            if (porMembro.TryGetValue(membro, out var conexoes))
            {
                conexoes.TryRemove(connectionId, out _);
            }
        }
    }

    /// <summary>
    /// Esquece as conexões do usuário na campanha e devolve quais eram.
    /// </summary>
    public IReadOnlyList<string> Retirar(Guid campanhaId, Guid userId)
    {
        if (!porMembro.TryRemove((campanhaId, userId), out var conexoes))
        {
            return [];
        }

        foreach (var connectionId in conexoes.Keys)
        {
            if (porConexao.TryGetValue(connectionId, out var campanhas))
            {
                campanhas.TryRemove((campanhaId, userId), out _);
            }
        }

        return [.. conexoes.Keys];
    }
}
