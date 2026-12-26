using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Uploads;

namespace RPGuild.Application.Voz;

/// <summary>
/// A chamada de voz da campanha: entrar, sair, mudo e os recados entre os navegadores. A voz vai direto de um navegador
/// para o outro (WebRTC); aqui só passa quem está na chamada. Todos os membros recebem as mudanças, dentro ou fora dela.
/// </summary>
public sealed class ChamadaService(
    SalasDeVoz salas,
    ICampanhaRepository campanhas,
    AcessoACampanha acessos,
    IStorageService storage,
    ServidoresDeVoz servidores,
    EventosDaChamada eventos,
    AvisosDaChamada avisos,
    IFilaDeAvisosDaChamada fila)
{
    /// <summary>Uma oferta só de voz tem uns 3 KB.</summary>
    public const int SinalTamanhoMaximo = 20_000;

    public const int PeerIdTamanhoMaximo = 64;

    public async Task<Resultado<ChamadaResponse>> ObterAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        return acesso.Sucesso ? Chamada(campanhaId) : acesso.Erro!;
    }

    public async Task<EntradaNaChamadaResponse> EntrarAsync(
        Guid userId, Guid campanhaId, string? peerId, bool mudo, bool semSom, bool voltando, string connectionId, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(peerId) || peerId.Length > PeerIdTamanhoMaximo)
        {
            return Recusada(ErrosDaEntrada.Invalida);
        }

        if (await MembroAsync(userId, campanhaId, cancellationToken) is not { } eu)
        {
            return Recusada(ErrosDaEntrada.NaoEncontrada);
        }

        var entrada = salas.Entrar(campanhaId, eu, peerId, mudo, semSom, voltando, connectionId);
        if (entrada.Resultado != ResultadoDaEntrada.Entrou)
        {
            return Recusada(entrada.Resultado switch
            {
                ResultadoDaEntrada.Cheia => ErrosDaEntrada.Cheia,
                ResultadoDaEntrada.EmOutraAba => ErrosDaEntrada.EmOutraAba,
                _ => ErrosDaEntrada.Invalida,
            });
        }

        // Corrida com a remoção do jogador: se ela passou entre a conferência e a entrada, ele ficaria na chamada.
        if (await MembroAsync(userId, campanhaId, cancellationToken) is null)
        {
            salas.Retirar(campanhaId, userId);
            return Recusada(ErrosDaEntrada.NaoEncontrada);
        }

        foreach (var saida in entrada.Saidas ?? [])
        {
            if (saida.ConnectionId is { } antiga)
            {
                await eventos.ForaAsync([antiga], saida.CampanhaId, ForaDaChamadaEvento.OutraAba, cancellationToken);
            }

            if (saida.CampanhaId != campanhaId)
            {
                await AvisarMudancaAsync(saida.CampanhaId, cancellationToken);
            }
        }

        await AvisarMudancaAsync(campanhaId, cancellationToken);
        if (entrada.Abriu)
        {
            fila.EnfileirarChamada(campanhaId, userId);
        }

        return new(null, salas.Participantes(campanhaId), servidores.Para(userId));
    }

    public async Task SairAsync(string connectionId, CancellationToken cancellationToken)
    {
        if (salas.Sair(connectionId) is { } campanhaId)
        {
            await AvisarMudancaAsync(campanhaId, cancellationToken);
        }
    }

    public async Task MudarMudoAsync(string connectionId, bool mudo, bool semSom, CancellationToken cancellationToken)
    {
        if (salas.MudarMudo(connectionId, mudo, semSom) is { } campanhaId)
        {
            await AvisarMudancaAsync(campanhaId, cancellationToken);
        }
    }

    public Task SinalizarAsync(string connectionId, string? paraPeerId, string? dados, CancellationToken cancellationToken) =>
        paraPeerId is null || dados is not { Length: > 0 and <= SinalTamanhoMaximo }
        || salas.Caminho(connectionId, paraPeerId) is not var (campanhaId, de, para)
            ? Task.CompletedTask
            : eventos.SinalAsync(para, new(campanhaId, de, dados), cancellationToken);

    /// <summary>
    /// Passada a tolerância depois de a conexão cair: se a pessoa não voltou, ela sai da chamada.
    /// </summary>
    public async Task TirarSeNaoVoltouAsync(Guid campanhaId, string peerId, CancellationToken cancellationToken)
    {
        if (salas.TirarSeNaoVoltou(campanhaId, peerId))
        {
            await AvisarMudancaAsync(campanhaId, cancellationToken);
        }
    }

    /// <summary>
    /// A pessoa deixou de ser membro da campanha.
    /// </summary>
    public async Task RetirarAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken)
    {
        if (salas.Retirar(campanhaId, userId) is not { } saida)
        {
            return;
        }

        if (saida.ConnectionId is { } conexao)
        {
            await eventos.ForaAsync([conexao], campanhaId, ForaDaChamadaEvento.Removido, cancellationToken);
        }

        await AvisarMudancaAsync(campanhaId, cancellationToken);
    }

    /// <summary>
    /// A pessoa trocou a foto dela na campanha: se está na chamada, os outros veem a nova.
    /// </summary>
    public async Task TrocarFotoAsync(Guid campanhaId, Guid userId, string? avatarUrl, CancellationToken cancellationToken)
    {
        if (salas.TrocarFoto(campanhaId, userId, avatarUrl))
        {
            await AvisarMudancaAsync(campanhaId, cancellationToken);
        }
    }

    /// <summary>
    /// A campanha vai ser excluída: a chamada e os avisos dela acabam.
    /// </summary>
    public async Task EncerrarAsync(Guid campanhaId, CancellationToken cancellationToken)
    {
        await eventos.ForaAsync(salas.Encerrar(campanhaId), campanhaId, ForaDaChamadaEvento.Encerrada, cancellationToken);
        await avisos.LimparAsync(campanhaId, cancellationToken);
    }

    private async Task AvisarMudancaAsync(Guid campanhaId, CancellationToken cancellationToken)
    {
        if (await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken) is not { } campanha)
        {
            return;
        }

        List<Guid> membros = [campanha.Mestre.Id, .. campanha.Jogadores.Select(j => j.Pessoa.Id)];
        var chamada = Chamada(campanhaId);
        await eventos.MudouAsync(membros, chamada, cancellationToken);
        if (chamada.Participantes.Count == 0)
        {
            await avisos.LimparAsync(campanhaId, cancellationToken);
        }
    }

    private async Task<PessoaDaCampanhaResponse?> MembroAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var campanha = await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken);
        var pessoa = campanha is null
            ? null
            : campanha.Mestre.Id == userId ? campanha.Mestre : campanha.Jogadores.FirstOrDefault(j => j.Pessoa.Id == userId)?.Pessoa;
        return pessoa is null
            ? null
            : new(pessoa.Id, pessoa.Nome, pessoa.Nick, pessoa.AvatarPath is { } path ? storage.ObterUrlPublica(path) : null);
    }

    private ChamadaResponse Chamada(Guid campanhaId) => new(campanhaId, salas.Participantes(campanhaId));

    private static EntradaNaChamadaResponse Recusada(string erro) => new(erro, [], []);
}
