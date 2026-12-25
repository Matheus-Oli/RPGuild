using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Comum;
using RPGuild.Application.Conversas;
using RPGuild.Application.Fichas;
using RPGuild.Application.Homebrew;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Oficina;
using RPGuild.Application.Uploads;
using RPGuild.Application.Voz;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Documentos;
using RPGuild.Domain.Homebrew;
using RPGuild.Domain.Oficina;

namespace RPGuild.Application.Campanhas;

/// <param name="Prazo">Quando ela é apagada de vez.</param>
public sealed record CampanhaCanceladaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("system")] SistemaDaCampanhaResponse Sistema,
    [property: JsonPropertyName("gmName")] string MestreNome,
    [property: JsonPropertyName("deadline")] DateTimeOffset Prazo);

public sealed record FichaDaDespedidaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("portraitUrl")] string? RetratoUrl,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("notes")] JsonElement Anotacoes);

/// <param name="DonoNome">Null: é de quem está vendo.</param>
public sealed record DocumentoDaDespedidaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("title")] string Titulo,
    [property: JsonPropertyName("content")] JsonElement Conteudo,
    [property: JsonPropertyName("ownerName")] string? DonoNome);

/// <param name="Salva">Já tem uma cópia igual entre as criações salvas da pessoa.</param>
public sealed record CriacaoDaDespedidaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("type")] string Tipo,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("data")] JsonElement Dados,
    [property: JsonPropertyName("isSaved")] bool Salva);

public sealed record DespedidaResponse(
    [property: JsonPropertyName("campaign")] CampanhaCanceladaResponse Campanha,
    [property: JsonPropertyName("ruleOptions")] OpcoesDeRegrasResponse OpcoesDeRegras,
    [property: JsonPropertyName("characters")] IReadOnlyList<FichaDaDespedidaResponse> Fichas,
    [property: JsonPropertyName("documents")] IReadOnlyList<DocumentoDaDespedidaResponse> Documentos,
    [property: JsonPropertyName("homebrew")] IReadOnlyList<CriacaoDaDespedidaResponse> Criacoes);

/// <param name="Criacoes">Os ids das criações; null = todas as que a pessoa via.</param>
public sealed record LevarParaAOficinaRequest([property: JsonPropertyName("homebrewIds")] IReadOnlyList<Guid>? Criacoes);

public sealed record DocumentoDaDespedida(Documento Documento, string DonoNome);

/// <summary>
/// O que o jogador via da campanha, lido direto (a campanha cancelada não abre pelos serviços normais).
/// </summary>
public interface IDespedidaRepository
{
    Task<IReadOnlyList<Domain.Fichas.Ficha>> FichasAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Os dele, os públicos e os que foram compartilhados com ele.
    /// </summary>
    Task<IReadOnlyList<DocumentoDaDespedida>> DocumentosAsync(Guid campanhaId, Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// As cópias da pessoa vindas de campanhas deste mestre (sem rastrear).
    /// </summary>
    Task<IReadOnlyList<ItemSalvo>> SalvosDoMestreAsync(Guid userId, Guid mestreId, CancellationToken cancellationToken);

    Task AdicionarSalvosAsync(IReadOnlyList<ItemSalvo> salvos, CancellationToken cancellationToken);
}

/// <summary>
/// As campanhas de um mestre suspenso ou banido. Suspenso: continuam, e os jogadores são avisados. Banido: são canceladas,
/// somem para todos, e cada jogador tem <see cref="Campanha.PrazoDaDespedida"/> para baixar o que via e levar as criações
/// para a oficina dele. Desfeito o banimento nesse prazo, elas voltam.
/// </summary>
public sealed class CampanhasCanceladas(
    ICampanhaRepository campanhas,
    ICampanhasCanceladasRepository canceladas,
    IDespedidaRepository despedida,
    IHomebrewRepository homebrew,
    IOficinaRepository oficina,
    CampanhaService campanhaService,
    ChatDaCampanha chat,
    ChamadaService chamadas,
    EventosDaCampanha eventos,
    INotificador notificador,
    IStorageService storage,
    TimeProvider relogio,
    ILogger<CampanhasCanceladas> logger)
{
    public async Task<Func<CancellationToken, Task>> PrepararAvisoDeSuspensaoAsync(
        Guid mestreId, DateTimeOffset ate, CancellationToken cancellationToken)
    {
        var dele = await DoMestreAsync(mestreId, cancellationToken);
        return ct => AvisarJogadoresAsync(dele, c => new MestreSuspenso(c.Campanha.Id, c.Campanha.Nome, c.Mestre.Nome, ate), ct);
    }

    /// <summary>
    /// Dentro da transação do banimento. Devolve o que fazer depois de confirmar: fechar as páginas abertas e avisar.
    /// </summary>
    public async Task<Func<CancellationToken, Task>> CancelarDoMestreAsync(Guid mestreId, CancellationToken cancellationToken)
    {
        var dele = await DoMestreAsync(mestreId, cancellationToken);
        var agora = relogio.GetUtcNow();
        foreach (var guardada in dele)
        {
            // Antes de cancelar: os avisos da chamada são achados pelos membros.
            await chamadas.EncerrarAsync(guardada.Campanha.Id, cancellationToken);
        }

        foreach (var campanha in await canceladas.DoMestreAsync(mestreId, canceladas: false, cancellationToken))
        {
            campanha.Cancelar(agora);
        }

        await campanhas.SalvarAlteracoesAsync(cancellationToken);
        return async ct =>
        {
            foreach (var (campanha, _, _, _) in dele)
            {
                await eventos.CampanhaExcluidaAsync(campanha.Id, campanha.Nome, ct);
                await chat.SumirAsync(campanha.Id, ct);
            }

            await AvisarJogadoresAsync(
                dele, c => new CampanhaCancelada(c.Campanha.Id, c.Campanha.Nome, c.Mestre.Nome, agora + Campanha.PrazoDaDespedida), ct);
        };
    }

    public async Task<Func<CancellationToken, Task>> RestaurarDoMestreAsync(Guid mestreId, CancellationToken cancellationToken)
    {
        foreach (var campanha in await canceladas.DoMestreAsync(mestreId, canceladas: true, cancellationToken))
        {
            campanha.Restaurar();
        }

        await campanhas.SalvarAlteracoesAsync(cancellationToken);
        var dele = await DoMestreAsync(mestreId, cancellationToken);
        return async ct =>
        {
            foreach (var guardada in dele)
            {
                await chat.AvisarMudancaAsync(guardada.Campanha.Id, ct);
            }

            await AvisarJogadoresAsync(dele, c => new CampanhaRestaurada(c.Campanha.Id, c.Campanha.Nome, c.Mestre.Nome), ct);
        };
    }

    public async Task<List<CampanhaCanceladaResponse>> ListarAsync(Guid userId, CancellationToken cancellationToken) =>
        [.. (await canceladas.CanceladasDoJogadorAsync(userId, cancellationToken)).Select(Resposta)];

    public async Task<Resultado<DespedidaResponse>> VerAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        if (await DoJogadorAsync(userId, campanhaId, cancellationToken) is not { } guardada)
        {
            return ErrosDeCampanha.CampanhaNaoEncontrada;
        }

        var fichas = await despedida.FichasAsync(campanhaId, userId, cancellationToken);
        var documentos = await despedida.DocumentosAsync(campanhaId, userId, cancellationToken);
        var criacoes = await homebrew.ListarAsync(campanhaId, soLiberadas: true, cancellationToken);
        var salvas = await SalvasAsync(userId, guardada.Campanha.OwnerId, cancellationToken);
        return new DespedidaResponse(
            Resposta(guardada),
            OpcoesDeRegrasResponse.De(guardada.Campanha.OpcoesDeRegras),
            [
                .. fichas.Select(f => new FichaDaDespedidaResponse(
                    f.Id, f.Nome, f.RetratoPath is null ? null : storage.ObterUrlPublica(f.RetratoPath), Json(f.Dados), Json(f.Anotacoes))),
            ],
            [
                .. documentos.Select(d => new DocumentoDaDespedidaResponse(
                    d.Documento.Id, d.Documento.Titulo, Json(d.Documento.Conteudo), d.Documento.OwnerId == userId ? null : d.DonoNome)),
            ],
            [.. criacoes.Select(c => new CriacaoDaDespedidaResponse(c.Id, c.Tipo, c.Nome, Json(c.Payload), salvas.Contains(Chave(c))))]);
    }

    /// <summary>
    /// Guarda cópias privadas, com o nome do mestre, nas criações salvas da pessoa. A que ela já levou não repete.
    /// </summary>
    public async Task<Resultado<Vazio>> LevarParaAOficinaAsync(
        Guid userId, Guid campanhaId, LevarParaAOficinaRequest request, CancellationToken cancellationToken)
    {
        if (await DoJogadorAsync(userId, campanhaId, cancellationToken) is not { } guardada)
        {
            return ErrosDeCampanha.CampanhaNaoEncontrada;
        }

        var campanha = guardada.Campanha;
        var salvas = await SalvasAsync(userId, campanha.OwnerId, cancellationToken);
        var novas = (await homebrew.ListarAsync(campanhaId, soLiberadas: true, cancellationToken))
            .Where(c => request.Criacoes is null || request.Criacoes.Contains(c.Id))
            .Where(c => salvas.Add(Chave(c)))
            .Select(c => ItemSalvo.DeCampanha(userId, campanha.OwnerId, campanha.SystemId, c, relogio.GetUtcNow()))
            .ToList();
        if (novas.Count > 0
            && await oficina.ContarSalvosAsync(userId, cancellationToken) + novas.Count > RegrasDaOficina.MaximoDeSalvos)
        {
            return ErrosDaOficina.SalvosDemais;
        }

        await despedida.AdicionarSalvosAsync(novas, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Job diário: apaga de vez as que passaram do prazo.
    /// </summary>
    public async Task ApagarVencidasAsync(CancellationToken cancellationToken)
    {
        foreach (var campanha in await canceladas.CanceladasAntesDeAsync(relogio.GetUtcNow() - Campanha.PrazoDaDespedida, cancellationToken))
        {
            try
            {
                await campanhaService.ApagarAsync(campanha, cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                // As outras não esperam por ela; amanhã o job tenta de novo.
                logger.LogError(ex, "Falha ao apagar a campanha cancelada {CampanhaId}", campanha.Id);
            }
        }
    }

    private async Task<List<CampanhaGuardada>> DoMestreAsync(Guid mestreId, CancellationToken cancellationToken)
    {
        List<CampanhaGuardada> lista = [];
        foreach (var campanha in await canceladas.DoMestreAsync(mestreId, canceladas: false, cancellationToken))
        {
            if (await campanhas.BuscarComPessoasAsync(campanha.Id, cancellationToken) is { } guardada)
            {
                lista.Add(guardada);
            }
        }

        return lista;
    }

    private async Task AvisarJogadoresAsync(
        List<CampanhaGuardada> lista, Func<CampanhaGuardada, Aviso> aviso, CancellationToken cancellationToken)
    {
        foreach (var guardada in lista)
        {
            foreach (var jogador in guardada.Jogadores)
            {
                await notificador.NotificarAsync(jogador.Pessoa.Id, aviso(guardada), cancellationToken);
            }
        }
    }

    private async Task<CampanhaGuardada?> DoJogadorAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken) =>
        await canceladas.BuscarCanceladaAsync(campanhaId, cancellationToken) is { } guardada
        && guardada.Jogadores.Any(j => j.Pessoa.Id == userId)
            ? guardada
            : null;

    private async Task<HashSet<(string, string, string)>> SalvasAsync(Guid userId, Guid mestreId, CancellationToken cancellationToken) =>
        [.. (await despedida.SalvosDoMestreAsync(userId, mestreId, cancellationToken)).Select(s => (s.Tipo, s.Nome, s.Payload))];

    private static (string Tipo, string Nome, string Payload) Chave(CriacaoDaCampanha c) => (c.Tipo, c.Nome, c.Payload);

    private static CampanhaCanceladaResponse Resposta(CampanhaGuardada c) => new(
        c.Campanha.Id,
        c.Campanha.Nome,
        new SistemaDaCampanhaResponse(c.Sistema.Slug, c.Sistema.Nome),
        c.Mestre.Nome,
        c.Campanha.ApagadaEm!.Value);

    private static JsonElement Json(string texto)
    {
        using var documento = JsonDocument.Parse(texto);
        return documento.RootElement.Clone();
    }
}

/// <summary>
/// Job diário (Hangfire).
/// </summary>
public sealed class LimpezaDeCampanhasCanceladas(CampanhasCanceladas campanhas)
{
    public const string IdDoJob = "limpeza-de-campanhas-canceladas";

    public Task ExecutarAsync(CancellationToken cancellationToken) => campanhas.ApagarVencidasAsync(cancellationToken);
}
