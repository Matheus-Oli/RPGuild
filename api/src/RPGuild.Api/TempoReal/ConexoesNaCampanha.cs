using System.Collections.Concurrent;
using RPGuild.Application.Musicas;
using RPGuild.Application.Rolagens;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Quais conexões de cada usuário entraram nos grupos de cada campanha, para a API conseguir tirá-las de lá (o SignalR
/// não lista os membros de um grupo), e quais estão com a bandeja aberta. Em memória: a API roda numa VM só, sem
/// backplane, e um reinício derruba as conexões junto. Preenchido pelo <see cref="CampaignHub"/> (JoinCampaign,
/// LeaveCampaign, OpenTray, CloseTray e desconexão).
/// </summary>
public sealed class ConexoesNaCampanha(TimeProvider relogio) : IPresencaNaBandeja, IPresencaNaCampanha
{
    private readonly DateTimeOffset desdeQueSubiu = relogio.GetUtcNow();
    private readonly ConcurrentDictionary<Guid, DateTimeOffset> ultimaSaida = new();
    private readonly ConcurrentDictionary<(Guid CampanhaId, Guid UserId), ConcurrentDictionary<string, byte>> porMembro = new();
    private readonly ConcurrentDictionary<string, ConcurrentDictionary<(Guid CampanhaId, Guid UserId), byte>> porConexao = new();

    // A bandeja muda a presença (a lista de quem está com ela aberta): as alterações passam pela trava, para cada uma
    // saber se a lista mudou.
    private readonly Lock travaDaBandeja = new();
    private readonly Dictionary<(Guid CampanhaId, Guid UserId), HashSet<string>> naBandeja = [];
    private readonly Dictionary<string, HashSet<(Guid CampanhaId, Guid UserId)>> bandejasDaConexao = [];

    public void Entrou(Guid campanhaId, Guid userId, string connectionId)
    {
        porMembro.GetOrAdd((campanhaId, userId), _ => new())[connectionId] = 0;
        porConexao.GetOrAdd(connectionId, _ => new())[(campanhaId, userId)] = 0;
    }

    public bool Esta(Guid campanhaId, Guid userId, string connectionId) =>
        porMembro.TryGetValue((campanhaId, userId), out var conexoes) && conexoes.ContainsKey(connectionId);

    public void Saiu(Guid campanhaId, Guid userId, string connectionId)
    {
        if (porMembro.TryGetValue((campanhaId, userId), out var conexoes))
        {
            conexoes.TryRemove(connectionId, out _);
            ultimaSaida[campanhaId] = relogio.GetUtcNow();
        }

        if (porConexao.TryGetValue(connectionId, out var campanhas))
        {
            campanhas.TryRemove((campanhaId, userId), out _);
        }
    }

    /// <summary>
    /// As conexões do usuário que entraram nos grupos da campanha (JoinCampaign).
    /// </summary>
    public IReadOnlyList<string> Conexoes(Guid campanhaId, Guid userId) =>
        porMembro.TryGetValue((campanhaId, userId), out var conexoes) ? [.. conexoes.Keys] : [];

    /// <summary>
    /// Sem registro de ninguém (a API acabou de subir), conta desde a subida: quem estava reconecta em segundos.
    /// </summary>
    public DateTimeOffset? VaziaDesde(Guid campanhaId) =>
        porMembro.Any(m => m.Key.CampanhaId == campanhaId && !m.Value.IsEmpty)
            ? null
            : ultimaSaida.GetValueOrDefault(campanhaId, desdeQueSubiu);

    /// <summary>
    /// Devolve se o usuário passou a estar na bandeja (era a primeira conexão dele com ela aberta).
    /// </summary>
    public bool AbriuBandeja(Guid campanhaId, Guid userId, string connectionId)
    {
        lock (travaDaBandeja)
        {
            if (!naBandeja.TryGetValue((campanhaId, userId), out var conexoes))
            {
                naBandeja[(campanhaId, userId)] = conexoes = [];
            }

            var primeira = conexoes.Count == 0;
            conexoes.Add(connectionId);
            if (!bandejasDaConexao.TryGetValue(connectionId, out var bandejas))
            {
                bandejasDaConexao[connectionId] = bandejas = [];
            }

            bandejas.Add((campanhaId, userId));
            return primeira;
        }
    }

    /// <summary>
    /// Devolve se o usuário saiu da bandeja (era a última conexão dele com ela aberta).
    /// </summary>
    public bool FechouBandeja(Guid campanhaId, Guid userId, string connectionId)
    {
        lock (travaDaBandeja)
        {
            if (bandejasDaConexao.TryGetValue(connectionId, out var bandejas))
            {
                bandejas.Remove((campanhaId, userId));
            }

            return TirarDaBandeja((campanhaId, userId), connectionId);
        }
    }

    /// <summary>
    /// As conexões do usuário com a bandeja da campanha aberta.
    /// </summary>
    public IReadOnlyList<string> ConexoesNaBandeja(Guid campanhaId, Guid userId)
    {
        lock (travaDaBandeja)
        {
            return naBandeja.TryGetValue((campanhaId, userId), out var conexoes) ? [.. conexoes] : [];
        }
    }

    public IReadOnlyCollection<Guid> UsuariosNaBandeja(Guid campanhaId)
    {
        lock (travaDaBandeja)
        {
            return [.. naBandeja.Where(b => b.Key.CampanhaId == campanhaId && b.Value.Count > 0).Select(b => b.Key.UserId)];
        }
    }

    public bool EstaNaBandeja(Guid campanhaId, Guid userId)
    {
        lock (travaDaBandeja)
        {
            return naBandeja.TryGetValue((campanhaId, userId), out var conexoes) && conexoes.Count > 0;
        }
    }

    /// <summary>
    /// A conexão caiu: ela sai de todas as campanhas e de todas as bandejas. Devolve as campanhas em que a lista de quem
    /// está com a bandeja aberta mudou.
    /// </summary>
    public IReadOnlyList<Guid> Desconectou(string connectionId)
    {
        if (porConexao.TryRemove(connectionId, out var campanhas))
        {
            foreach (var membro in campanhas.Keys)
            {
                if (porMembro.TryGetValue(membro, out var conexoes))
                {
                    conexoes.TryRemove(connectionId, out _);
                    ultimaSaida[membro.CampanhaId] = relogio.GetUtcNow();
                }
            }
        }

        lock (travaDaBandeja)
        {
            if (!bandejasDaConexao.Remove(connectionId, out var bandejas))
            {
                return [];
            }

            return [.. bandejas.Where(b => TirarDaBandeja(b, connectionId)).Select(b => b.CampanhaId).Distinct()];
        }
    }

    /// <summary>
    /// Esquece as conexões do usuário na campanha (nos grupos e na bandeja) e devolve quais eram.
    /// </summary>
    public IReadOnlyList<string> Retirar(Guid campanhaId, Guid userId)
    {
        HashSet<string> retiradas = [];
        if (porMembro.TryRemove((campanhaId, userId), out var conexoes))
        {
            ultimaSaida[campanhaId] = relogio.GetUtcNow();
            foreach (var connectionId in conexoes.Keys)
            {
                if (porConexao.TryGetValue(connectionId, out var campanhas))
                {
                    campanhas.TryRemove((campanhaId, userId), out _);
                }

                retiradas.Add(connectionId);
            }
        }

        lock (travaDaBandeja)
        {
            if (naBandeja.Remove((campanhaId, userId), out var naDele))
            {
                foreach (var connectionId in naDele)
                {
                    if (bandejasDaConexao.TryGetValue(connectionId, out var bandejas))
                    {
                        bandejas.Remove((campanhaId, userId));
                    }

                    retiradas.Add(connectionId);
                }
            }
        }

        return [.. retiradas];
    }

    // Chamado com a trava. Devolve se era a última conexão do usuário com a bandeja aberta.
    private bool TirarDaBandeja((Guid CampanhaId, Guid UserId) membro, string connectionId)
    {
        if (!naBandeja.TryGetValue(membro, out var conexoes) || !conexoes.Remove(connectionId))
        {
            return false;
        }

        if (conexoes.Count == 0)
        {
            naBandeja.Remove(membro);
            return true;
        }

        return false;
    }
}
