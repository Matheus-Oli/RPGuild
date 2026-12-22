namespace RPGuild.Api.TempoReal;

/// <summary>
/// Qual mapa mental cada conexão do <see cref="CampaignHub"/> está com aberto (uma aba mostra um por vez). Em memória,
/// pelo mesmo motivo da <see cref="ConexoesNaCampanha"/>. A mesma pessoa em várias abas conta uma vez.
/// </summary>
public sealed class PresencaNosMapasMentais
{
    private readonly Lock trava = new();
    private readonly Dictionary<string, (MapaAberto Mapa, Guid UserId)> porConexao = [];

    public void Abriu(MapaAberto mapa, Guid userId, string connectionId)
    {
        lock (trava)
        {
            porConexao[connectionId] = (mapa, userId);
        }
    }

    /// <summary>
    /// Devolve o mapa que a conexão estava com aberto, ou null se não era nenhum.
    /// </summary>
    public MapaAberto? Fechou(string connectionId)
    {
        lock (trava)
        {
            return porConexao.Remove(connectionId, out var aberto) ? aberto.Mapa : null;
        }
    }

    /// <summary>
    /// O usuário saiu da campanha. Devolve os mapas que ele estava com abertos.
    /// </summary>
    public IReadOnlyList<MapaAberto> Retirar(Guid campanhaId, Guid userId)
    {
        lock (trava)
        {
            var dele = porConexao.Where(c => c.Value.UserId == userId && c.Value.Mapa.CampanhaId == campanhaId).ToList();
            dele.ForEach(c => porConexao.Remove(c.Key));
            return [.. dele.Select(c => c.Value.Mapa).Distinct()];
        }
    }

    public IReadOnlyList<Guid> Usuarios(MapaAberto mapa)
    {
        lock (trava)
        {
            return [.. porConexao.Values.Where(a => a.Mapa == mapa).Select(a => a.UserId).Distinct()];
        }
    }
}

public sealed record MapaAberto(Guid CampanhaId, Guid MapaId);
