using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Homebrew;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Taberna;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Contas;
using RPGuild.Domain.Homebrew;
using RPGuild.Domain.Oficina;

namespace RPGuild.Application.Oficina;

/// <summary>
/// A oficina: cada pessoa guarda as próprias criações dos três sistemas, publica (na oficina do perfil) ou deixa privada (só
/// quem tem o link abre), salva as dos outros e leva para as campanhas em que é mestre. Tudo exige conta.
/// </summary>
public sealed class OficinaService(
    IOficinaRepository oficina,
    IHomebrewRepository homebrew,
    ISistemasRepository sistemas,
    IIdentityService identity,
    IStorageService storage,
    AcessoACampanha acessos,
    ICampanhaRepository campanhas,
    EventosDaCampanha eventosDaCampanha,
    EventosDoHomebrew eventosDoHomebrew,
    INotificador notificador,
    TimeProvider relogio)
{
    // Sem os que se confundem (0/O, 1/l/I), como nos links de convite.
    private const string Alfabeto = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

    public async Task<List<ItemDaOficinaResponse>> ListarMinhasAsync(Guid userId, CancellationToken cancellationToken) =>
        await RespostasAsync(await oficina.ListarDoAutorAsync(userId, userId, soPublicas: false, cancellationToken), userId, cancellationToken);

    /// <summary>
    /// A oficina de alguém: só as públicas, mesmo para o próprio dono.
    /// </summary>
    public async Task<Resultado<List<ItemDaOficinaResponse>>> ListarDeAsync(Guid userId, string nick, CancellationToken cancellationToken)
    {
        var autor = Nick.EhValido(nick) ? await identity.BuscarPorNickAsync(Nick.Normalizar(nick), cancellationToken) : null;
        if (autor is null)
        {
            return ErrosDaTaberna.PerfilNaoEncontrado;
        }

        return await RespostasAsync(await oficina.ListarDoAutorAsync(autor.Id, userId, soPublicas: true, cancellationToken), userId, cancellationToken);
    }

    /// <summary>
    /// As públicas de todo mundo, também as de quem pede, uma página de cada vez (a primeira é a 1).
    /// </summary>
    public async Task<Resultado<PaginaDaComunidadeResponse>> ListarDaComunidadeAsync(
        Guid userId, string? sistema, string? tipo, string? busca, bool soDeAmigos, bool maisSalvas, int pagina, CancellationToken cancellationToken)
    {
        int? sistemaId = null;
        if (!string.IsNullOrWhiteSpace(sistema))
        {
            if (await sistemas.BuscarPorSlugAsync(sistema, cancellationToken) is not { } achado)
            {
                return ErrosDaOficina.SistemaInvalido;
            }

            sistemaId = achado.Id;
        }

        var texto = busca?.Trim() ?? "";
        var filtro = new FiltroDaComunidade(
            sistemaId,
            string.IsNullOrWhiteSpace(tipo) ? null : tipo,
            texto.Length == 0 ? null : texto[..Math.Min(texto.Length, RegrasDaOficina.BuscaTamanhoMaximo)],
            soDeAmigos,
            maisSalvas);
        var pular = (Math.Clamp(pagina, 1, RegrasDaOficina.MaximoDePaginas) - 1) * RegrasDaOficina.PorPagina;

        // Uma a mais só para saber se há outra página.
        var guardados = await oficina.ListarDaComunidadeAsync(filtro, userId, pular, RegrasDaOficina.PorPagina + 1, cancellationToken);
        return new PaginaDaComunidadeResponse(
            await RespostasAsync([.. guardados.Take(RegrasDaOficina.PorPagina)], userId, cancellationToken),
            guardados.Count > RegrasDaOficina.PorPagina);
    }

    public async Task<Resultado<ItemDaOficinaResponse>> VerAsync(Guid userId, string codigo, CancellationToken cancellationToken)
    {
        if (await oficina.VerPorCodigoAsync(codigo, userId, cancellationToken) is not { } guardado)
        {
            return ErrosDaOficina.NaoEncontrado;
        }

        return (await RespostasAsync([guardado], userId, cancellationToken))[0];
    }

    public async Task<Resultado<ItemDaOficinaResponse>> PublicarAsync(
        Guid userId, PublicarItemRequest request, CancellationToken cancellationToken)
    {
        var sistema = await sistemas.BuscarPorSlugAsync(request.Sistema!, cancellationToken);
        if (sistema is null || RegrasDoHomebrew.TiposDoSistema(sistema.Id) is not { } tipos)
        {
            return ErrosDaOficina.SistemaInvalido;
        }

        if (!tipos.Contains(request.Tipo!))
        {
            return ErrosDaOficina.TipoDeOutroSistema;
        }

        if (await oficina.ContarDoAutorAsync(userId, soPublicas: false, cancellationToken) >= RegrasDaOficina.MaximoDeItens)
        {
            return ErrosDaOficina.ItensDemais;
        }

        var item = ItemDaOficina.Criar(
            userId,
            sistema.Id,
            request.Tipo!,
            request.Nome!.Trim(),
            request.Dados!.Value.GetRawText(),
            request.Publica!.Value,
            RandomNumberGenerator.GetString(Alfabeto, ItemDaOficina.CodigoTamanho),
            relogio.GetUtcNow());
        await oficina.AdicionarAsync(item, cancellationToken);
        await oficina.SalvarAlteracoesAsync(cancellationToken);
        return await VerAsync(userId, item.Codigo, cancellationToken);
    }

    /// <summary>
    /// Avisa quem salvou, uma vez até a pessoa atualizar a cópia. Salvar sem mudar nada não conta como mudança.
    /// </summary>
    public async Task<Resultado<ItemDaOficinaResponse>> EditarAsync(
        Guid userId, Guid id, EditarItemRequest request, CancellationToken cancellationToken)
    {
        if (await oficina.BuscarAsync(userId, id, cancellationToken) is not { } item)
        {
            return ErrosDaOficina.NaoEncontrado;
        }

        var nome = request.Nome!.Trim();
        var payload = request.Dados!.Value.GetRawText();
        if (nome != item.Nome || !MesmoJson(payload, item.Payload))
        {
            item.Editar(nome, payload, relogio.GetUtcNow());
            // Fora do ar, quem salvou não recebe a versão nova.
            var avisar = item.RemocaoId is null ? await oficina.ParaAvisarAsync(id, cancellationToken) : [];
            foreach (var salvo in avisar)
            {
                salvo.MarcarAvisado();
            }

            await oficina.SalvarAlteracoesAsync(cancellationToken);

            var autor = (await identity.BuscarPerfilAsync(userId, cancellationToken))!;
            foreach (var salvo in avisar)
            {
                await notificador.NotificarAsync(salvo.UserId, new ItemDaOficinaMudou(salvo.Nome, autor.Nome, autor.Nick), cancellationToken);
            }
        }

        return await VerAsync(userId, item.Codigo, cancellationToken);
    }

    public async Task<Resultado<ItemDaOficinaResponse>> MudarVisibilidadeAsync(
        Guid userId, Guid id, VisibilidadeDoItemRequest request, CancellationToken cancellationToken)
    {
        if (await oficina.BuscarAsync(userId, id, cancellationToken) is not { } item)
        {
            return ErrosDaOficina.NaoEncontrado;
        }

        if (item.RemocaoId is not null)
        {
            return ErrosDaOficina.ForaDoAr;
        }

        item.MudarVisibilidade(request.Publica!.Value);
        await oficina.SalvarAlteracoesAsync(cancellationToken);
        return await VerAsync(userId, item.Codigo, cancellationToken);
    }

    /// <summary>
    /// As cópias de quem salvou ficam.
    /// </summary>
    public async Task<Resultado<Vazio>> ApagarAsync(Guid userId, Guid id, CancellationToken cancellationToken)
    {
        if (await oficina.BuscarAsync(userId, id, cancellationToken) is not { } item)
        {
            return ErrosDaOficina.NaoEncontrado;
        }

        oficina.Remover(item);
        await oficina.SalvarAlteracoesAsync(cancellationToken);
        return Vazio.Valor;
    }

    public async Task<List<ItemSalvoResponse>> ListarSalvosAsync(Guid userId, CancellationToken cancellationToken)
    {
        var slugs = await SlugsAsync(cancellationToken);
        return [.. (await oficina.ListarSalvosAsync(userId, cancellationToken)).Select(s => Resposta(s, slugs))];
    }

    public async Task<Resultado<ItemDaOficinaResponse>> SalvarAsync(Guid userId, string codigo, CancellationToken cancellationToken)
    {
        if (await oficina.VerPorCodigoAsync(codigo, userId, cancellationToken) is not { } guardado)
        {
            return ErrosDaOficina.NaoEncontrado;
        }

        if (guardado.Item.UserId == userId)
        {
            return ErrosDaOficina.ItemProprio;
        }

        if (guardado.SalvoId is null)
        {
            if (await oficina.ContarSalvosAsync(userId, cancellationToken) >= RegrasDaOficina.MaximoDeSalvos)
            {
                return ErrosDaOficina.SalvosDemais;
            }

            await oficina.SalvarCopiaAsync(ItemSalvo.Criar(userId, guardado.Item, relogio.GetUtcNow()), cancellationToken);
        }

        return await VerAsync(userId, codigo, cancellationToken);
    }

    public async Task<Resultado<Vazio>> TirarDosSalvosAsync(Guid userId, Guid id, CancellationToken cancellationToken)
    {
        if (await oficina.BuscarSalvoAsync(userId, id, cancellationToken) is not { } busca)
        {
            return ErrosDaOficina.SalvoNaoEncontrado;
        }

        oficina.RemoverSalvo(busca.Salvo);
        await oficina.SalvarAlteracoesAsync(cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Traz a versão de agora para a cópia. Não mexe no que já foi para as campanhas.
    /// </summary>
    public async Task<Resultado<Vazio>> AtualizarSalvoAsync(Guid userId, Guid id, CancellationToken cancellationToken)
    {
        if (await oficina.BuscarSalvoAsync(userId, id, cancellationToken) is not { } busca)
        {
            return ErrosDaOficina.SalvoNaoEncontrado;
        }

        if (busca.Item is null)
        {
            return ErrosDaOficina.AutorApagou;
        }

        if (busca.Item.RemocaoId is not null)
        {
            return ErrosDaOficina.AtualizacaoForaDoAr;
        }

        busca.Salvo.Atualizar(busca.Item);
        await oficina.SalvarAlteracoesAsync(cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// O mestre põe cópias das próprias criações e das salvas no homebrew da campanha, escondidas, e a seção Homebrew liga se
    /// estava desligada. A que a campanha já tem igual não entra de novo.
    /// </summary>
    public async Task<Resultado<LevadasDaOficinaResponse>> LevarParaACampanhaAsync(
        Guid userId, Guid campanhaId, LevarDaOficinaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var campanha = acesso.Valor!;
        if (RegrasDoHomebrew.TiposDoSistema(campanha.SystemId) is null)
        {
            return ErrosDoHomebrew.SistemaSemHomebrew;
        }

        var escolhidas = new List<Escolhida>();
        if (request.Itens is { Count: > 0 } itens)
        {
            var minhas = await oficina.ListarDoAutorAsync(userId, userId, soPublicas: false, cancellationToken);
            escolhidas.AddRange(minhas.Where(m => itens.Contains(m.Item.Id))
                .Select(m => new Escolhida(m.Item.SystemId, m.Item.Tipo, m.Item.Nome, m.Item.Payload)));
        }

        if (request.Salvos is { Count: > 0 } salvos)
        {
            var salvas = await oficina.ListarSalvosAsync(userId, cancellationToken);
            escolhidas.AddRange(salvas.Where(s => salvos.Contains(s.Salvo.Id))
                .Select(s => new Escolhida(s.Salvo.SystemId, s.Salvo.Tipo, s.Salvo.Nome, s.Salvo.Payload)));
        }

        if (escolhidas.Any(e => e.SistemaId != campanha.SystemId))
        {
            return ErrosDaOficina.OutroSistema;
        }

        var daCampanha = await homebrew.ListarAsync(campanhaId, soLiberadas: false, cancellationToken);
        var novas = escolhidas
            .Where(e => !daCampanha.Any(c => c.Tipo == e.Tipo && c.Nome == e.Nome && MesmoJson(c.Payload, e.Payload)))
            .Select(e => CriacaoDaCampanha.Criar(campanhaId, e.Tipo, e.Nome, e.Payload, relogio.GetUtcNow()))
            .ToList();
        if (daCampanha.Count + novas.Count > RegrasDoHomebrew.MaximoNaCampanha)
        {
            return ErrosDoHomebrew.CriacoesDemais;
        }

        foreach (var nova in novas)
        {
            await homebrew.AdicionarAsync(nova, cancellationToken);
        }

        await homebrew.SalvarAlteracoesAsync(cancellationToken);

        var opcoes = campanha.OpcoesDeRegras;
        if (campanha.MudarOpcoesDeRegras(
            opcoes.TemRegra(RegrasDoHomebrew.Regra) ? opcoes : opcoes with { RegrasOpcionais = [.. opcoes.RegrasOpcionais, RegrasDoHomebrew.Regra] }))
        {
            await campanhas.SalvarAlteracoesAsync(cancellationToken);
            await eventosDaCampanha.OpcoesDeRegrasMudaramAsync(
                campanhaId, OpcoesDeRegrasResponse.De(campanha.OpcoesDeRegras), cancellationToken);
        }

        if (novas.Count > 0)
        {
            // Um evento só: o front busca a lista inteira de novo.
            await eventosDoHomebrew.MudouAsync(campanhaId, novas[0].Id, "created", soOMestre: true, cancellationToken);
        }

        return new LevadasDaOficinaResponse(novas.Count, escolhidas.Count - novas.Count);
    }

    private sealed record Escolhida(int SistemaId, string Tipo, string Nome, string Payload);

    private static bool MesmoJson(string a, string b) => JsonNode.DeepEquals(JsonNode.Parse(a), JsonNode.Parse(b));

    private async Task<Dictionary<int, string>> SlugsAsync(CancellationToken cancellationToken) =>
        (await sistemas.ListarAsync(cancellationToken)).ToDictionary(s => s.Id, s => s.Slug);

    private async Task<List<ItemDaOficinaResponse>> RespostasAsync(
        IReadOnlyList<ItemGuardado> guardados, Guid userId, CancellationToken cancellationToken)
    {
        var slugs = await SlugsAsync(cancellationToken);
        return
        [
            .. guardados.Select(g => new ItemDaOficinaResponse(
                g.Item.Id,
                slugs[g.Item.SystemId],
                g.Item.Tipo,
                g.Item.Nome,
                Json(g.Item.Payload),
                g.Item.Publica,
                g.Item.Codigo,
                g.Salvamentos,
                g.Item.UserId == userId,
                g.SalvoId,
                g.Denunciado,
                g.Item.RemocaoId,
                Autor(g.Autor),
                g.Item.UpdatedAt)),
        ];
    }

    private ItemSalvoResponse Resposta(SalvoGuardado s, Dictionary<int, string> slugs) => new(
        s.Salvo.Id,
        slugs[s.Salvo.SystemId],
        s.Salvo.Tipo,
        s.Salvo.Nome,
        Json(s.Salvo.Payload),
        s.VersaoAtual > s.Salvo.Versao,
        s.VersaoAtual is null && !s.Salvo.DeCampanhaCancelada,
        s.Salvo.DeCampanhaCancelada,
        s.Autor is null ? null : Autor(s.Autor),
        s.Salvo.CreatedAt);

    private AutorDoItemResponse Autor(PessoaDaLista p) =>
        new(p.Nome, p.Nick, p.AvatarPath is null ? null : storage.ObterUrlPublica(p.AvatarPath));

    private static JsonElement Json(string payload)
    {
        using var dados = JsonDocument.Parse(payload);
        return dados.RootElement.Clone();
    }
}
