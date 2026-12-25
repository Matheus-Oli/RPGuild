using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.SaidaDePlayer;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Fichas;

namespace RPGuild.Application.Fichas;

/// <summary>
/// Fichas da campanha. O dono vê, edita e exclui; o mestre só vê as dos jogadores (nas dele, as de NPC, é o dono).
/// Para qualquer outra pessoa a ficha "não existe" (404).
/// </summary>
public sealed partial class FichaService(
    IFichaRepository fichas,
    AcessoACampanha acessos,
    ISaidaRepository saidas,
    IStorageService storage,
    EventosDaFicha eventos,
    ITransacao transacao,
    TimeProvider relogio,
    ILogger<FichaService> logger)
{
    private static readonly string[] CamposDoPatch = ["name", "portraitPath", "data", "notes"];

    /// <summary>
    /// Mestre: todas as fichas da campanha. Jogador: só as dele.
    /// </summary>
    public async Task<Resultado<FichaNaListaResponse[]>> ListarAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        var lista = await fichas.ListarDaCampanhaAsync(campanhaId, mestreId, userId == mestreId ? null : userId, cancellationToken);
        return lista
            .Select(f => new FichaNaListaResponse(
                f.Id, f.Nome, Url(f.RetratoPath), new DonoNaListaResponse(f.Dono.Id, f.Dono.Nome, f.Dono.Nick), f.Npc, f.AtualizadoEm, f.Pronta))
            .ToArray();
    }

    /// <summary>
    /// Qualquer membro (mestre ou jogador) cria fichas, sem limite; quem cria é o dono. O request já chega validado.
    /// </summary>
    public async Task<Resultado<FichaResponse>> CriarAsync(
        Guid userId, Guid campanhaId, CriarFichaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (request.Pronta && acesso.Valor!.OwnerId != userId)
        {
            return ErrosDeFicha.SoOMestreFazPronta;
        }

        if (!RetratoDoUsuario(userId, request.RetratoPath))
        {
            return ErrosDeFicha.RetratoForaDaPasta;
        }

        var ficha = Ficha.Criar(
            campanhaId,
            userId,
            request.Nome.Trim(),
            request.RetratoPath,
            ObjetoOuVazio(request.Dados),
            ObjetoOuVazio(request.Anotacoes),
            relogio.GetUtcNow(),
            request.Pronta);
        await fichas.AdicionarAsync(ficha, cancellationToken);
        await fichas.SalvarAlteracoesAsync(cancellationToken);

        var criada = await fichas.BuscarAsync(ficha.Id, cancellationToken)
            ?? throw new InvalidOperationException($"A ficha {ficha.Id} sumiu logo depois de criada.");
        return Resposta(criada, userId);
    }

    public async Task<Resultado<FichaResponse>> DetalheAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken)
    {
        var guardada = await fichas.BuscarAsync(fichaId, cancellationToken);
        return guardada is not null && await PodeVerAsync(guardada, userId, cancellationToken) ? Resposta(guardada, userId) : ErrosDeFicha.FichaNaoEncontrada;
    }

    /// <summary>
    /// Os aliados de quem chama na campanha: as fichas de jogadores de outras pessoas (só ids e nomes), para escolher o
    /// alvo de uma Atividade de Acampamento (Fabula Ultima, passo 14).
    /// </summary>
    public async Task<Resultado<AliadoResponse[]>> AliadosAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var lista = await fichas.ListarDaCampanhaAsync(campanhaId, acesso.Valor!.OwnerId, null, cancellationToken);
        return lista
            .Where(f => !f.Npc && f.Dono.Id != userId)
            .Select(f => new AliadoResponse(f.Id, f.Nome, f.Dono.Nome))
            .ToArray();
    }

    /// <summary>
    /// Os NPCs que o mestre deixou "em cena" para o jogador Estudar (Fabula Ultima, passo 18): só id, nome, retrato e a
    /// época do estudo. A ficha do NPC continua sendo só do mestre; o que o resultado libera vem da rolagem.
    /// </summary>
    public async Task<Resultado<AlvoDeEstudoResponse[]>> AlvosDeEstudoAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        var lista = await fichas.ListarDaCampanhaAsync(campanhaId, mestreId, null, cancellationToken);
        var alvos = new List<AlvoDeEstudoResponse>();
        foreach (var npc in lista.Where(f => f.Npc))
        {
            if (await fichas.BuscarAsync(npc.Id, cancellationToken) is { } guardada && Rolagens.EstudoDeNpc.PodeEstudar(guardada.Ficha.Dados))
            {
                alvos.Add(new AlvoDeEstudoResponse(npc.Id, npc.Nome, Url(npc.RetratoPath), Rolagens.EstudoDeNpc.Epoca(guardada.Ficha.Dados)));
            }
        }

        return alvos.ToArray();
    }

    /// <summary>
    /// Fabula Ultima, passo 18: o Villain entra em cena (ou escalona em cena) e cada ficha de jogador da campanha ganha 1
    /// Ponto de Fabula (livro, p. 102–103). Só o mestre. É a única porta para mexer nos Pontos de Fabula de outra ficha:
    /// soma <c>data.fabulaPoints</c> (padrão 3, teto 999) e nada mais. Cada dono e o mestre recebem CharacterUpdated.
    /// </summary>
    public async Task<Resultado<VilaoEntrouResponse>> VilaoEntraEmCenaAsync(
        Guid userId, Guid campanhaId, VilaoEntraRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        if (userId != mestreId)
        {
            return ErrosDeFicha.SoOMestreNoVilao;
        }

        var quantos = Math.Clamp(request.Count ?? 1, 1, 3);
        var ids = (await fichas.ListarDaCampanhaAsync(campanhaId, mestreId, null, cancellationToken))
            .Where(f => !f.Npc)
            .Select(f => f.Id)
            .ToList();
        var avisos = new List<(Ficha Ficha, JsonElement Patch)>();
        await transacao.ExecutarAsync(
            async () =>
            {
                foreach (var id in ids)
                {
                    if (await fichas.BuscarParaAlterarAsync(id, cancellationToken) is not { } guardada)
                    {
                        continue;
                    }

                    var ficha = guardada.Ficha;
                    var dados = JsonNode.Parse(ficha.Dados)!.AsObject();
                    if (dados["system"]?.GetValue<string>() != "fu" || dados["kind"]?.GetValue<string>() == "npc")
                    {
                        continue;
                    }

                    var atuais = dados["fabulaPoints"] is { } pontos && pontos.GetValueKind() == JsonValueKind.Number ? pontos.GetValue<int>() : 3;
                    var novo = Math.Min(999, atuais + quantos);
                    dados["fabulaPoints"] = novo;
                    ficha.Atualizar(ficha.Nome, ficha.RetratoPath, dados.ToJsonString(RegrasDeFicha.Json), ficha.Anotacoes, relogio.GetUtcNow());
                    var corpo = new JsonObject { ["data"] = new JsonObject { ["fabulaPoints"] = novo } };
                    avisos.Add((ficha, JsonDocument.Parse(corpo.ToJsonString(RegrasDeFicha.Json)).RootElement.Clone()));
                }

                await fichas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        foreach (var (ficha, patch) in avisos)
        {
            await eventos.FichaAtualizadaAsync(ficha, mestreId, patch, cancellationToken);
        }

        return new VilaoEntrouResponse(avisos.Count);
    }

    /// <summary>
    /// Um membro da campanha dá o benefício de uma Atividade de Acampamento à ficha de Fabula Ultima de um aliado: o
    /// benefício entra em <c>data.camp.active</c> dele, sem mexer em mais nada (a ficha de quem recebe não é editável por
    /// outro jogador; esta é a única porta). O dono e o mestre recebem CharacterUpdated.
    /// </summary>
    public async Task<Resultado<Vazio>> ReceberBeneficioDeAcampamentoAsync(
        Guid userId, Guid fichaId, BeneficioDeAcampamentoRequest request, CancellationToken cancellationToken)
    {
        if (!BeneficiosDeAcampamento.Valido(request))
        {
            return ErrosDeFicha.BeneficioInvalido;
        }

        Erro? erro = null;
        FichaGuardada? guardada = null;
        JsonElement patch = default;
        await transacao.ExecutarAsync(
            async () =>
            {
                guardada = await fichas.BuscarParaAlterarAsync(fichaId, cancellationToken);
                if (guardada is null || !(await acessos.DeMembroAsync(userId, guardada.Ficha.CampaignId, cancellationToken)).Sucesso)
                {
                    erro = ErrosDeFicha.FichaNaoEncontrada;
                    return;
                }

                var ficha = guardada.Ficha;
                var dados = JsonNode.Parse(ficha.Dados)!.AsObject();
                if (ficha.OwnerId == guardada.MestreId || dados["system"]?.GetValue<string>() != "fu")
                {
                    erro = ErrosDeFicha.FichaNaoAceitaBeneficio;
                    return;
                }

                var camp = dados["camp"] as JsonObject ?? [];
                var ativos = camp["active"] as JsonArray ?? [];
                if (ativos.Count >= BeneficiosDeAcampamento.Maximo)
                {
                    erro = ErrosDeFicha.BeneficioInvalido;
                    return;
                }

                ativos.Add(new JsonObject
                {
                    ["id"] = Guid.NewGuid().ToString(),
                    ["activity"] = request.Activity,
                    ["from"] = request.From.Trim(),
                    ["note"] = (request.Note ?? string.Empty).Trim(),
                    ["used"] = false,
                });
                camp["active"] = ativos;
                dados["camp"] = camp;
                if (RegrasDeFicha.Tamanho(dados) + RegrasDeFicha.Tamanho(JsonNode.Parse(ficha.Anotacoes)!.AsObject()) > RegrasDeFicha.DadosTamanhoMaximo)
                {
                    erro = ErrosDeFicha.DadosGrandesDemais;
                    return;
                }

                ficha.Atualizar(ficha.Nome, ficha.RetratoPath, dados.ToJsonString(RegrasDeFicha.Json), ficha.Anotacoes, relogio.GetUtcNow());
                await fichas.SalvarAlteracoesAsync(cancellationToken);
                var corpo = new JsonObject { ["data"] = new JsonObject { ["camp"] = new JsonObject { ["active"] = ativos.DeepClone() } } };
                patch = JsonDocument.Parse(corpo.ToJsonString(RegrasDeFicha.Json)).RootElement.Clone();
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.FichaAtualizadaAsync(guardada!.Ficha, guardada.MestreId, patch, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// JSON Merge Patch com qualquer subconjunto de nome, retratoPath, dados e anotacoes. Em dados e anotacoes o merge é
    /// recursivo e null apaga a chave; null no campo inteiro deixa {}. O limite de 512 KB vale para o resultado.
    /// Retrato trocado ou removido é apagado do storage. Depois de gravar, o dono e o mestre recebem CharacterUpdated.
    /// </summary>
    public async Task<Resultado<FichaResponse>> AlterarAsync(
        Guid userId, Guid fichaId, JsonElement patch, CancellationToken cancellationToken)
    {
        if (ValidarPatch(userId, patch) is { } invalido)
        {
            return invalido;
        }

        Erro? erro = null;
        FichaGuardada? guardada = null;
        string? retratoAntigo = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                guardada = await fichas.BuscarParaAlterarAsync(fichaId, cancellationToken);
                erro = guardada is null ? ErrosDeFicha.FichaNaoEncontrada
                    : (SoOsStatus(patch) || SoOsItensDoFabulaUltima(patch, guardada.Ficha.Dados) || CamposDoMestre.SoOsDoMestre(patch, guardada.Ficha.Dados))
                        && guardada.MestreId == userId ? null
                    : ErroDeAlteracao(guardada, userId);
                if (erro is not null)
                {
                    return;
                }

                var ficha = guardada!.Ficha;
                var nome = patch.TryGetProperty("name", out var novoNome) ? novoNome.GetString()!.Trim() : ficha.Nome;
                var retrato = patch.TryGetProperty("portraitPath", out var novoRetrato) ? novoRetrato.GetString() : ficha.RetratoPath;
                var dados = Mesclar(ficha.Dados, patch, "data");
                var anotacoes = Mesclar(ficha.Anotacoes, patch, "notes");
                if (RegrasDeFicha.Tamanho(dados) + RegrasDeFicha.Tamanho(anotacoes) > RegrasDeFicha.DadosTamanhoMaximo)
                {
                    erro = ErrosDeFicha.DadosGrandesDemais;
                    return;
                }

                retratoAntigo = ficha.RetratoPath;
                ficha.Atualizar(
                    nome, retrato, dados.ToJsonString(RegrasDeFicha.Json), anotacoes.ToJsonString(RegrasDeFicha.Json), relogio.GetUtcNow());
                await fichas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        if (retratoAntigo is not null && retratoAntigo != guardada!.Ficha.RetratoPath)
        {
            await ApagarRetratoAsync(retratoAntigo, cancellationToken);
        }

        await eventos.FichaAtualizadaAsync(guardada!.Ficha, guardada.MestreId, patch.Clone(), cancellationToken);
        return Resposta(guardada, userId);
    }

    /// <summary>
    /// Só o dono, com o nome da ficha e a frase de confirmação. Apaga o retrato do storage, e o dono e o mestre
    /// recebem CharacterDeleted.
    /// </summary>
    public async Task<Resultado<Vazio>> ExcluirAsync(
        Guid userId, Guid fichaId, ExcluirFichaRequest request, CancellationToken cancellationToken)
    {
        var guardada = await fichas.BuscarAsync(fichaId, cancellationToken);
        if (guardada is null)
        {
            return ErrosDeFicha.FichaNaoEncontrada;
        }

        if (ErroDeAlteracao(guardada, userId) is { } erro)
        {
            return erro;
        }

        var ficha = guardada.Ficha;
        if (ficha.Pronta && ficha.OwnerId != guardada.MestreId)
        {
            return ErrosDeFicha.ProntaNaoSeExclui;
        }

        if (!ConfirmacaoDeExclusaoDaFicha.Confere(ficha.Nome, request.ConfirmacaoNome, request.ConfirmacaoFrase))
        {
            return ErrosDeFicha.ConfirmacaoIncorreta;
        }

        fichas.Remover(ficha);
        await fichas.SalvarAlteracoesAsync(cancellationToken);

        if (ficha.RetratoPath is not null)
        {
            await ApagarRetratoAsync(ficha.RetratoPath, cancellationToken);
        }

        await eventos.FichaExcluidaAsync(ficha, guardada.MestreId, cancellationToken);
        if (ficha.Pronta)
        {
            await eventos.ProntasMudaramAsync(ficha, cancellationToken);
        }

        return Vazio.Valor;
    }

    /// <summary>
    /// O dono, o mestre e, no personagem pronto disponível que ainda está com o mestre, os jogadores que podem escolhê-lo.
    /// </summary>
    internal static async Task<bool> PodeVerAsync(
        FichaGuardada guardada, Guid userId, AcessoACampanha acessos, CancellationToken cancellationToken) =>
        guardada.Ficha.OwnerId == userId
        || guardada.MestreId == userId
        || (guardada.Ficha.OwnerId == guardada.MestreId
            && guardada.Ficha.DisponivelPara(userId)
            && (await acessos.DeMembroAsync(userId, guardada.Ficha.CampaignId, cancellationToken)).Sucesso);

    private Task<bool> PodeVerAsync(FichaGuardada guardada, Guid userId, CancellationToken cancellationToken) =>
        PodeVerAsync(guardada, userId, acessos, cancellationToken);

    // O mestre vê a ficha do jogador, mas não altera (403); quem não vê, nem fica sabendo que ela existe (404).
    private static Erro? ErroDeAlteracao(FichaGuardada guardada, Guid userId) =>
        guardada.Ficha.OwnerId == userId ? null
        : guardada.MestreId == userId ? ErrosDeFicha.SoODono
        : ErrosDeFicha.FichaNaoEncontrada;

    /// <summary>
    /// O mestre pode ligar e desligar os status da ficha de um jogador (Fabula Ultima, passo 1): um patch só com
    /// <c>data.statuses</c>, e cada status um booleano. Qualquer outra chave continua sendo só do dono.
    /// </summary>
    private static bool SoOsStatus(JsonElement patch) =>
        patch.EnumerateObject().Count() == 1
        && patch.TryGetProperty("data", out var dados)
        && dados.ValueKind == JsonValueKind.Object
        && dados.EnumerateObject().Count() == 1
        && dados.TryGetProperty("statuses", out var status)
        && status.ValueKind == JsonValueKind.Object
        && status.EnumerateObject().Any()
        && status.EnumerateObject().All(s => s.Value.ValueKind is JsonValueKind.True or JsonValueKind.False);

    /// <summary>
    /// O mestre pode pôr itens (como Rare Items) no inventário da ficha de Fabula Ultima de um jogador (passo 7): um
    /// patch só com <c>data.inventory.items</c>, uma lista de objetos. Zenit, equipamento e o resto continuam do dono.
    /// </summary>
    private static bool SoOsItensDoFabulaUltima(JsonElement patch, string dadosGuardados)
    {
        if (patch.EnumerateObject().Count() != 1
            || !patch.TryGetProperty("data", out var dados)
            || dados.ValueKind != JsonValueKind.Object
            || dados.EnumerateObject().Count() != 1
            || !dados.TryGetProperty("inventory", out var inventario)
            || inventario.ValueKind != JsonValueKind.Object
            || inventario.EnumerateObject().Count() != 1
            || !inventario.TryGetProperty("items", out var itens)
            || itens.ValueKind != JsonValueKind.Array
            || !itens.EnumerateArray().All(i => i.ValueKind == JsonValueKind.Object))
        {
            return false;
        }

        try
        {
            using var guardados = JsonDocument.Parse(dadosGuardados);
            return guardados.RootElement.ValueKind == JsonValueKind.Object
                && guardados.RootElement.TryGetProperty("system", out var sistema)
                && sistema.ValueKind == JsonValueKind.String
                && sistema.GetString() == "fu";
        }
        catch (JsonException)
        {
            return false;
        }
    }

    // A forma do patch, antes de buscar a ficha: o mesmo 400 que o FluentValidation daria num corpo comum.
    private static Erro? ValidarPatch(Guid userId, JsonElement patch)
    {
        if (patch.ValueKind != JsonValueKind.Object)
        {
            return ErrosDeFicha.PatchInvalido("O corpo precisa ser um objeto JSON (JSON Merge Patch).");
        }

        var desconhecidos = patch.EnumerateObject().Select(p => p.Name).Where(nome => !CamposDoPatch.Contains(nome)).ToArray();
        if (desconhecidos.Length > 0)
        {
            return ErrosDeFicha.PatchInvalido(
                $"Campos que não podem ser alterados: {string.Join(", ", desconhecidos)}. Use {string.Join(", ", CamposDoPatch)}.");
        }

        if (patch.TryGetProperty("name", out var nome))
        {
            if (nome.ValueKind != JsonValueKind.String || string.IsNullOrWhiteSpace(nome.GetString()))
            {
                return ErrosDeFicha.PatchInvalido("Informe o nome da ficha.");
            }

            if (nome.GetString()!.Trim().Length > RegrasDeFicha.NomeTamanhoMaximo)
            {
                return ErrosDeFicha.PatchInvalido($"O nome pode ter no máximo {RegrasDeFicha.NomeTamanhoMaximo} caracteres.");
            }
        }

        if (patch.TryGetProperty("portraitPath", out var retrato))
        {
            if (retrato.ValueKind is not (JsonValueKind.String or JsonValueKind.Null))
            {
                return ErrosDeFicha.PatchInvalido("O portraitPath precisa ser um texto ou null.");
            }

            if (retrato.GetString() is { } path
                && (path.Length > RegrasDeFicha.RetratoPathTamanhoMaximo || !CaminhoDeRetrato.PertenceAo(userId, path)))
            {
                return ErrosDeFicha.RetratoForaDaPasta;
            }
        }

        foreach (var campo in (string[])["data", "notes"])
        {
            if (patch.TryGetProperty(campo, out var valor) && valor.ValueKind is not (JsonValueKind.Object or JsonValueKind.Null))
            {
                return ErrosDeFicha.PatchInvalido($"O campo {campo} precisa ser um objeto JSON ou null.");
            }
        }

        return null;
    }

    // Sem o campo no patch, fica como está; null deixa {}; objeto faz o merge recursivo.
    private static JsonObject Mesclar(string atual, JsonElement patch, string campo)
    {
        var objeto = JsonNode.Parse(atual)!.AsObject();
        if (!patch.TryGetProperty(campo, out var valor))
        {
            return objeto;
        }

        return valor.ValueKind == JsonValueKind.Null ? [] : MergePatch.Aplicar(objeto, JsonNode.Parse(valor.GetRawText()))!.AsObject();
    }

    private static string ObjetoOuVazio(JsonElement? json) =>
        json is { ValueKind: JsonValueKind.Object } objeto ? JsonSerializer.Serialize(objeto, RegrasDeFicha.Json) : "{}";

    private static bool RetratoDoUsuario(Guid userId, string? path) => path is null || CaminhoDeRetrato.PertenceAo(userId, path);

    // A ficha já foi salva: um arquivo órfão no bucket não justifica falhar a requisição.
    private async Task ApagarRetratoAsync(string path, CancellationToken cancellationToken)
    {
        try
        {
            await storage.ApagarAsync(path, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao apagar o retrato {Path} do storage", path);
        }
    }

    private FichaResponse Resposta(FichaGuardada guardada, Guid userId)
    {
        var (ficha, dono) = (guardada.Ficha, guardada.Dono);
        return new FichaResponse(
            ficha.Id,
            ficha.CampaignId,
            ficha.Nome,
            Url(ficha.RetratoPath),
            new PessoaDaCampanhaResponse(dono.Id, dono.Nome, dono.Nick, Url(dono.AvatarPath)),
            Npc: ficha.OwnerId == guardada.MestreId,
            PodeEditar: ficha.OwnerId == userId,
            Json(ficha.Dados),
            Json(ficha.Anotacoes),
            ficha.CreatedAt,
            ficha.UpdatedAt,
            ficha.Pronta);
    }

    private static JsonElement Json(string texto)
    {
        using var documento = JsonDocument.Parse(texto);
        return documento.RootElement.Clone();
    }

    private string? Url(string? path) => path is null ? null : storage.ObterUrlPublica(path);
}
