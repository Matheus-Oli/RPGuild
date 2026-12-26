using RPGuild.Application.Campanhas;

namespace RPGuild.Application.Voz;

/// <summary>
/// Quem está na chamada de voz de cada campanha. Em memória: a API roda numa VM só, e depois de um reinício os
/// navegadores entram de novo sozinhos (a voz não passa pela API). Cada pessoa fica numa chamada só, de uma aba só.
/// </summary>
public sealed class SalasDeVoz(TimeProvider relogio)
{
    /// <summary>Cada navegador manda a própria voz para todos os outros: acima disso a internet de casa não dá conta.</summary>
    public const int MaximoDePessoas = 8;

    /// <summary>Quem perde a conexão com a API continua na chamada por este tempo, para dar tempo de voltar.</summary>
    public static readonly TimeSpan Tolerancia = TimeSpan.FromSeconds(25);

    /// <summary>Abrir e fechar a chamada em seguida não avisa o grupo de novo.</summary>
    public static readonly TimeSpan IntervaloEntreAvisos = TimeSpan.FromMinutes(10);

    private readonly Lock trava = new();
    private readonly Dictionary<Guid, List<NaSala>> salas = [];
    private readonly Dictionary<Guid, DateTimeOffset> avisadaEm = [];

    private sealed class NaSala
    {
        public required PessoaDaCampanhaResponse Pessoa { get; set; }

        public required string PeerId { get; init; }

        public required DateTimeOffset EntrouEm { get; init; }

        public required bool Mudo { get; set; }

        public required bool SemSom { get; set; }

        /// <summary>Null enquanto a conexão com a API está caída.</summary>
        public required string? ConnectionId { get; set; }

        public DateTimeOffset CaiuEm { get; set; }
    }

    /// <param name="voltando">
    /// O navegador já estava na chamada e reconectou. Se a pessoa entrou por outra aba nesse meio tempo, vale a outra.
    /// </param>
    public EntradaNaSala Entrar(
        Guid campanhaId, PessoaDaCampanhaResponse pessoa, string peerId, bool mudo, bool semSom, bool voltando, string connectionId)
    {
        lock (trava)
        {
            var sala = salas.GetValueOrDefault(campanhaId) ?? [];
            if (sala.Find(p => p.PeerId == peerId) is { } jaEstava)
            {
                if (jaEstava.Pessoa.UserId != pessoa.UserId)
                {
                    return new(ResultadoDaEntrada.Invalida);
                }

                jaEstava.Pessoa = pessoa;
                jaEstava.Mudo = mudo;
                jaEstava.SemSom = semSom;
                jaEstava.ConnectionId = connectionId;
                return new(ResultadoDaEntrada.Entrou);
            }

            var outras = salas.SelectMany(s => s.Value.Where(p => p.Pessoa.UserId == pessoa.UserId).Select(p => (CampanhaId: s.Key, Pessoa: p))).ToList();
            if (voltando && outras.Count > 0)
            {
                return new(ResultadoDaEntrada.EmOutraAba);
            }

            if (sala.Count(p => p.Pessoa.UserId != pessoa.UserId) >= MaximoDePessoas)
            {
                return new(ResultadoDaEntrada.Cheia);
            }

            foreach (var (deOnde, antiga) in outras)
            {
                Tirar(deOnde, antiga);
            }

            sala.Add(new NaSala
            {
                Pessoa = pessoa,
                PeerId = peerId,
                Mudo = mudo,
                SemSom = semSom,
                EntrouEm = relogio.GetUtcNow(),
                ConnectionId = connectionId,
            });
            salas[campanhaId] = sala;
            return new(
                ResultadoDaEntrada.Entrou,
                Abriu: sala.Count == 1 && !voltando,
                [.. outras.Select(o => new SaidaDaSala(o.CampanhaId, o.Pessoa.ConnectionId))]);
        }
    }

    /// <summary>
    /// Devolve a campanha da chamada em que a conexão estava, ou null se não estava em nenhuma.
    /// </summary>
    public Guid? Sair(string connectionId)
    {
        lock (trava)
        {
            if (Achar(connectionId) is not var (campanhaId, pessoa))
            {
                return null;
            }

            Tirar(campanhaId, pessoa);
            return campanhaId;
        }
    }

    /// <summary>
    /// A conexão com a API caiu, mas a voz (direta entre os navegadores) pode continuar: a pessoa fica na sala até
    /// <see cref="TirarSeNaoVoltou"/>.
    /// </summary>
    public (Guid CampanhaId, string PeerId)? Caiu(string connectionId)
    {
        lock (trava)
        {
            if (Achar(connectionId) is not var (campanhaId, pessoa))
            {
                return null;
            }

            pessoa.ConnectionId = null;
            pessoa.CaiuEm = relogio.GetUtcNow();
            return (campanhaId, pessoa.PeerId);
        }
    }

    /// <summary>
    /// Devolve se tirou: não tira quem voltou nem quem caiu de novo há menos que a <see cref="Tolerancia"/>.
    /// </summary>
    public bool TirarSeNaoVoltou(Guid campanhaId, string peerId)
    {
        lock (trava)
        {
            if (salas.GetValueOrDefault(campanhaId)?.Find(p => p.PeerId == peerId) is not { ConnectionId: null } pessoa
                || relogio.GetUtcNow() - pessoa.CaiuEm < Tolerancia)
            {
                return false;
            }

            Tirar(campanhaId, pessoa);
            return true;
        }
    }

    /// <summary>
    /// Devolve a campanha se o microfone ou o fone mudou; null se já estavam assim ou se a conexão não está em nenhuma chamada.
    /// </summary>
    public Guid? MudarMudo(string connectionId, bool mudo, bool semSom)
    {
        lock (trava)
        {
            if (Achar(connectionId) is not var (campanhaId, pessoa) || (pessoa.Mudo == mudo && pessoa.SemSom == semSom))
            {
                return null;
            }

            pessoa.Mudo = mudo;
            pessoa.SemSom = semSom;
            return campanhaId;
        }
    }

    /// <summary>
    /// A pessoa deixou de ser membro da campanha. Null se ela não estava na chamada.
    /// </summary>
    public SaidaDaSala? Retirar(Guid campanhaId, Guid userId)
    {
        lock (trava)
        {
            if (salas.GetValueOrDefault(campanhaId)?.Find(p => p.Pessoa.UserId == userId) is not { } pessoa)
            {
                return null;
            }

            Tirar(campanhaId, pessoa);
            return new(campanhaId, pessoa.ConnectionId);
        }
    }

    /// <summary>
    /// A pessoa trocou a foto dela na campanha. Devolve se ela estava na chamada.
    /// </summary>
    public bool TrocarFoto(Guid campanhaId, Guid userId, string? avatarUrl)
    {
        lock (trava)
        {
            if (salas.GetValueOrDefault(campanhaId)?.Find(p => p.Pessoa.UserId == userId) is not { } pessoa)
            {
                return false;
            }

            pessoa.Pessoa = pessoa.Pessoa with { AvatarUrl = avatarUrl };
            return true;
        }
    }

    /// <summary>
    /// A campanha foi excluída. Devolve as conexões de quem estava na chamada.
    /// </summary>
    public IReadOnlyList<string> Encerrar(Guid campanhaId)
    {
        lock (trava)
        {
            avisadaEm.Remove(campanhaId);
            return salas.Remove(campanhaId, out var sala) ? [.. sala.Select(p => p.ConnectionId).OfType<string>()] : [];
        }
    }

    /// <summary>
    /// Na ordem em que entraram.
    /// </summary>
    public IReadOnlyList<ParticipanteDaChamada> Participantes(Guid campanhaId)
    {
        lock (trava)
        {
            return
            [
                .. (salas.GetValueOrDefault(campanhaId) ?? []).Select(p => new ParticipanteDaChamada(
                    p.Pessoa.UserId, p.Pessoa.Nome, p.Pessoa.Nick, p.Pessoa.AvatarUrl, p.PeerId, p.Mudo, p.SemSom, p.EntrouEm)),
            ];
        }
    }

    /// <summary>
    /// Para onde vai o recado de uma conexão a outra pessoa da mesma chamada. Null se as duas não estão na mesma, ou se a
    /// outra está sem conexão agora.
    /// </summary>
    public (Guid CampanhaId, string DePeerId, string ParaConnectionId)? Caminho(string connectionId, string paraPeerId)
    {
        lock (trava)
        {
            return Achar(connectionId) is var (campanhaId, de)
                && salas[campanhaId].Find(p => p.PeerId == paraPeerId) is { ConnectionId: { } para }
                    ? (campanhaId, de.PeerId, para)
                    : null;
        }
    }

    /// <summary>
    /// Se é hora de avisar o grupo de que a chamada abriu; se for, já conta como avisado.
    /// </summary>
    public bool PodeAvisar(Guid campanhaId)
    {
        lock (trava)
        {
            var agora = relogio.GetUtcNow();
            if (!salas.ContainsKey(campanhaId)
                || (avisadaEm.TryGetValue(campanhaId, out var ultima) && agora - ultima < IntervaloEntreAvisos))
            {
                return false;
            }

            avisadaEm[campanhaId] = agora;
            return true;
        }
    }

    // Os dois, chamados com a trava.
    private (Guid CampanhaId, NaSala Pessoa)? Achar(string connectionId)
    {
        foreach (var (campanhaId, sala) in salas)
        {
            if (sala.Find(p => p.ConnectionId == connectionId) is { } pessoa)
            {
                return (campanhaId, pessoa);
            }
        }

        return null;
    }

    private void Tirar(Guid campanhaId, NaSala pessoa)
    {
        var sala = salas[campanhaId];
        sala.Remove(pessoa);
        if (sala.Count == 0)
        {
            salas.Remove(campanhaId);
        }
    }
}

public enum ResultadoDaEntrada
{
    Entrou,
    Cheia,
    EmOutraAba,
    Invalida,
}

/// <param name="Abriu">Era a primeira pessoa: a chamada começou agora.</param>
/// <param name="Saidas">A mesma pessoa, tirada de onde estava (outra aba ou outra campanha).</param>
public sealed record EntradaNaSala(ResultadoDaEntrada Resultado, bool Abriu = false, IReadOnlyList<SaidaDaSala>? Saidas = null);

/// <param name="ConnectionId">Null se a conexão dela estava caída.</param>
public sealed record SaidaDaSala(Guid CampanhaId, string? ConnectionId);
