using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Application.Sessoes;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Rolagens da campanha, sorteadas no servidor. Ninguém edita nem apaga; as listas só mostram os últimos 7 dias.
/// Na rolagem oculta, só o mestre recebe os valores.
/// </summary>
public sealed class RolagemService(
    IRolagemRepository rolagens,
    AcessoACampanha acessos,
    IDados dados,
    EventosDasRolagens eventos,
    IStorageService storage,
    AgendaOptions agenda,
    TimeProvider relogio)
{
    /// <summary>
    /// Com ficha, só as suas (o mestre, só as dele: os NPCs). Sem ficha, rolagem livre de qualquer membro. A oculta é só do
    /// mestre e só pela bandeja. O request já chega validado. Quem rolou recebe sempre os valores, e ele e o mestre
    /// recebem o RollCreated.
    /// </summary>
    public async Task<Resultado<RolagemResponse>> RolarAsync(
        Guid userId, Guid campanhaId, RolarRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        var origem = RegrasDeRolagem.Origem(request.Origem)!.Value;
        var modo = request.Modo is null ? ModoDaRolagem.Normal : RegrasDeRolagem.Modo(request.Modo)!.Value;
        var visibilidade = request.Visibilidade is null
            ? VisibilidadeDaRolagem.Publica
            : RegrasDeRolagem.Visibilidade(request.Visibilidade)!.Value;

        FichaParaRolar? ficha = null;
        if (request.CharacterId is { } fichaId)
        {
            ficha = await rolagens.FichaAsync(fichaId, cancellationToken);
            if (ficha is null || ficha.CampanhaId != campanhaId)
            {
                return ErrosDeFicha.FichaNaoEncontrada;
            }

            if (ficha.DonoId != userId)
            {
                return ErrosDeRolagem.SoComAsSuasFichas;
            }
        }

        if (visibilidade == VisibilidadeDaRolagem.OcultaMestre)
        {
            if (userId != mestreId)
            {
                return ErrosDeRolagem.OcultaSoDoMestre;
            }

            if (origem != OrigemDaRolagem.Bandeja)
            {
                return ErrosDeRolagem.OcultaSoNaBandeja;
            }
        }

        // TODO(rolagens-r2): regras da bandeja antes de sortear: o modo da mesa (livre, só quando pedido, pausada), a espera
        // de 4 s entre as rolagens de cada pessoa e o pedido de teste aberto (pedido_id).

        var formula = FormulaDeDados.Interpretar(request.Formula, modo);
        if (!formula.Sucesso)
        {
            return formula.Erro!;
        }

        var rolada = formula.Valor!.Rolar(dados);
        if (!rolada.Sucesso)
        {
            return rolada.Erro!;
        }

        var rolagem = Rolagem.Criar(
            campanhaId,
            userId,
            ficha?.Id,
            ficha?.Nome,
            origem,
            string.IsNullOrWhiteSpace(request.Descricao) ? null : request.Descricao.Trim(),
            request.Formula,
            formula.Valor.Final,
            modo,
            visibilidade,
            request.Teste is { } teste
                ? JsonSerializer.Serialize(new { tipo = teste.Tipo.Trim(), chave = teste.Chave.Trim() }, RegrasDeRolagem.Json)
                : null,
            JsonSerializer.Serialize(rolada.Valor!.Resultados, RegrasDeRolagem.Json),
            rolada.Valor.Total,
            relogio.GetUtcNow());
        await rolagens.AdicionarAsync(rolagem, cancellationToken);
        await rolagens.SalvarAlteracoesAsync(cancellationToken);

        var autor = await rolagens.PessoaAsync(userId, cancellationToken);
        var resposta = Resposta(new RolagemGuardada(rolagem, autor), completa: true);
        await eventos.RolagemCriadaAsync(campanhaId, userId, mestreId, resposta, cancellationToken);
        return resposta;
    }

    /// <summary>
    /// O histórico da ficha: só o dono e o mestre da campanha (para os outros, a ficha "não existe").
    /// </summary>
    public async Task<Resultado<PaginaDeRolagensResponse>> HistoricoDaFichaAsync(
        Guid userId, Guid fichaId, HistoricoDaFichaRequest request, CancellationToken cancellationToken)
    {
        var ficha = await rolagens.FichaAsync(fichaId, cancellationToken);
        if (ficha is null || (ficha.DonoId != userId && ficha.MestreId != userId))
        {
            return ErrosDeFicha.FichaNaoEncontrada;
        }

        return await PaginaAsync(
            new FiltroDeRolagens(Desde(), FichaId: fichaId), request.Cursor, request.LimiteEfetivo, userId, ficha.MestreId, cancellationToken);
    }

    /// <summary>
    /// O histórico curto da bandeja: as últimas da campanha, para qualquer membro.
    /// </summary>
    public async Task<Resultado<RolagemResponse[]>> FeedAsync(
        Guid userId, Guid campanhaId, FeedDeRolagensRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var lista = await rolagens.ListarAsync(
            new FiltroDeRolagens(Desde(), CampanhaId: campanhaId), null, request.LimiteEfetivo, cancellationToken);
        return lista.Select(r => Resposta(r, PodeVerOsValores(r.Rolagem, userId, acesso.Valor!.OwnerId))).ToArray();
    }

    /// <summary>
    /// O painel do mestre: todas as rolagens da campanha, com filtros. O request já chega validado.
    /// </summary>
    public async Task<Resultado<PaginaDeRolagensResponse>> PainelAsync(
        Guid userId, Guid campanhaId, PainelDeRolagensRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var desde = Desde();
        DateTimeOffset? ate = null;
        if (PainelDeRolagensRequest.LerDia(request.Dia) is { } dia)
        {
            var inicioDoDia = InicioDoDia(dia);
            desde = inicioDoDia > desde ? inicioDoDia : desde;
            ate = InicioDoDia(dia.AddDays(1));
        }

        var filtro = new FiltroDeRolagens(
            desde,
            CampanhaId: campanhaId,
            FichaId: request.CharacterId,
            AutorId: request.UserId,
            Livre: request.Livre,
            Teste: string.IsNullOrWhiteSpace(request.Teste) ? null : request.Teste.Trim(),
            Ate: ate);
        return await PaginaAsync(filtro, request.Cursor, request.LimiteEfetivo, userId, userId, cancellationToken);
    }

    private async Task<PaginaDeRolagensResponse> PaginaAsync(
        FiltroDeRolagens filtro, string? cursor, int limite, Guid userId, Guid mestreId, CancellationToken cancellationToken)
    {
        var apos = string.IsNullOrEmpty(cursor) ? null : CursorDeRolagens.Decodificar(cursor);

        // Uma a mais para saber se há próxima página.
        var encontradas = await rolagens.ListarAsync(filtro, apos, limite + 1, cancellationToken);
        var pagina = encontradas.Take(limite).ToList();
        var proximo = encontradas.Count > limite
            ? new CursorDeRolagens(pagina[^1].Rolagem.CreatedAt, pagina[^1].Rolagem.Id).Codificar()
            : null;

        return new PaginaDeRolagensResponse(
            [.. pagina.Select(r => Resposta(r, PodeVerOsValores(r.Rolagem, userId, mestreId)))], proximo);
    }

    private DateTimeOffset Desde() => relogio.GetUtcNow() - RegrasDeRolagem.Retencao;

    /// <summary>
    /// Meia-noite do dia no fuso da agenda, em UTC. Se a meia-noite cair no buraco do horário de verão, vale a primeira
    /// hora que existe.
    /// </summary>
    private DateTimeOffset InicioDoDia(DateOnly dia)
    {
        var fuso = agenda.Fuso();
        var meiaNoite = dia.ToDateTime(TimeOnly.MinValue);
        while (fuso.IsInvalidTime(meiaNoite))
        {
            meiaNoite = meiaNoite.AddMinutes(30);
        }

        return new DateTimeOffset(TimeZoneInfo.ConvertTimeToUtc(meiaNoite, fuso), TimeSpan.Zero);
    }

    /// <summary>
    /// Só a rolagem oculta esconde os valores, e o mestre vê tudo (a oculta é sempre dele).
    /// </summary>
    private static bool PodeVerOsValores(Rolagem rolagem, Guid userId, Guid mestreId) =>
        rolagem.Visibilidade == VisibilidadeDaRolagem.Publica || userId == mestreId || userId == rolagem.UserId;

    /// <param name="completa">Com os valores. Sem eles, os resultados viram só <c>[{lados, quantidade}]</c> e o total, null.</param>
    private RolagemResponse Resposta(RolagemGuardada guardada, bool completa)
    {
        var (rolagem, autor) = (guardada.Rolagem, guardada.Autor);
        using var resultados = JsonDocument.Parse(completa ? rolagem.Resultados : SoOsDados(rolagem.Resultados));
        return new RolagemResponse(
            rolagem.Id,
            rolagem.CampaignId,
            new PessoaDaCampanhaResponse(autor.Id, autor.Nome, autor.Nick, autor.AvatarPath is null ? null : storage.ObterUrlPublica(autor.AvatarPath)),
            rolagem.PersonagemNome is null ? null : new PersonagemDaRolagemResponse(rolagem.CharacterId, rolagem.PersonagemNome),
            rolagem.Origem.Texto(),
            rolagem.Descricao,
            rolagem.Formula,
            rolagem.FormulaFinal,
            rolagem.Modo.Texto(),
            rolagem.Visibilidade.Texto(),
            resultados.RootElement.Clone(),
            completa ? rolagem.Total : null,
            rolagem.CreatedAt);
    }

    /// <summary>
    /// De cada termo de dado, só os lados e quantos dados a fórmula pediu (as explosões não contam: elas revelariam o
    /// resultado). Os números da fórmula ficam de fora: já estão na fórmula final.
    /// </summary>
    private static string SoOsDados(string resultados)
    {
        var termos = new JsonArray();
        foreach (var termo in JsonNode.Parse(resultados)!.AsArray())
        {
            if (termo?["lados"] is { } lados)
            {
                var quantidade = termo["dados"]!.AsArray().Count(dado => dado?["explodido"]?.GetValue<bool>() != true);
                termos.Add(new JsonObject { ["lados"] = lados.GetValue<int>(), ["quantidade"] = quantidade });
            }
        }

        return termos.ToJsonString();
    }
}
