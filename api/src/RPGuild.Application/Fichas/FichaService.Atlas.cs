using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Comum;
using RPGuild.Domain.Fichas;

namespace RPGuild.Application.Fichas;

/// <summary>
/// As regras dos Atlas do Fabula Ultima que mexem na ficha de outro jogador (passada das pendências, 20/12/2026).
/// </summary>
public sealed partial class FichaService
{
    /// <summary>Seções do Relógio Zero com os Poderes Combinados (Atlas High Fantasy, p. 131).</summary>
    public const int SecoesDoRelogioCombinado = 4;

    /// <summary>
    /// Os parceiros de Poder Zero Combinado (Atlas High Fantasy, p. 131): as fichas de jogador da campanha (menos as
    /// de quem pede), com o Relógio Zero de cada uma. Só ids, nomes e o relógio.
    /// </summary>
    public async Task<Resultado<ParceiroZeroResponse[]>> ParceirosZeroAsync(
        Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var lista = await fichas.ListarDaCampanhaAsync(campanhaId, acesso.Valor!.OwnerId, null, cancellationToken);
        var parceiros = new List<ParceiroZeroResponse>();
        foreach (var f in lista.Where(f => !f.Npc && f.Dono.Id != userId))
        {
            if (await fichas.BuscarAsync(f.Id, cancellationToken) is { } guardada
                && JsonNode.Parse(guardada.Ficha.Dados) is JsonObject dados
                && dados["system"]?.GetValue<string>() == "fu")
            {
                parceiros.Add(new ParceiroZeroResponse(f.Id, f.Nome, f.Dono.Nome, RelogioZero(dados)));
            }
        }

        return parceiros.ToArray();
    }

    /// <summary>
    /// Usa o efeito zero de uma dupla (Atlas High Fantasy, p. 131): só com os dois Relógios Zero cheios (4 seções), e
    /// apaga os dois. Quem pede é o dono da ficha <paramref name="fichaId"/>; o parceiro é outra ficha de jogador de
    /// Fabula Ultima da mesma campanha. Só <c>data.zeroPower.clock</c> muda nas duas.
    /// </summary>
    public async Task<Resultado<Vazio>> UsarPoderZeroCombinadoAsync(
        Guid userId, Guid fichaId, PoderZeroCombinadoRequest request, CancellationToken cancellationToken)
    {
        Erro? erro = null;
        var alteradas = new List<(FichaGuardada Guardada, JsonElement Patch)>();
        await transacao.ExecutarAsync(
            async () =>
            {
                var minha = await fichas.BuscarParaAlterarAsync(fichaId, cancellationToken);
                erro = minha is null ? ErrosDeFicha.FichaNaoEncontrada : ErroDeAlteracao(minha, userId);
                if (erro is not null)
                {
                    return;
                }

                var parceira = request.PartnerId == fichaId ? null : await fichas.BuscarParaAlterarAsync(request.PartnerId, cancellationToken);
                if (parceira is null || parceira.Ficha.CampaignId != minha!.Ficha.CampaignId || parceira.Ficha.OwnerId == parceira.MestreId)
                {
                    erro = ErrosDeFicha.ParceiroZeroInvalido;
                    return;
                }

                var dados = new[] { minha!, parceira }.Select(g => JsonNode.Parse(g.Ficha.Dados)!.AsObject()).ToArray();
                if (dados.Any(d => d["system"]?.GetValue<string>() != "fu" || d["zeroPower"] is not JsonObject))
                {
                    erro = ErrosDeFicha.ParceiroZeroInvalido;
                    return;
                }

                if (dados.Any(d => RelogioZero(d) < SecoesDoRelogioCombinado))
                {
                    erro = ErrosDeFicha.RelogiosZeroIncompletos;
                    return;
                }

                foreach (var (guardada, d) in new[] { minha!, parceira }.Zip(dados))
                {
                    ((JsonObject)d["zeroPower"]!)["clock"] = 0;
                    var ficha = guardada.Ficha;
                    ficha.Atualizar(ficha.Nome, ficha.RetratoPath, d.ToJsonString(RegrasDeFicha.Json), ficha.Anotacoes, relogio.GetUtcNow());
                    var corpo = new JsonObject { ["data"] = new JsonObject { ["zeroPower"] = new JsonObject { ["clock"] = 0 } } };
                    alteradas.Add((guardada, JsonDocument.Parse(corpo.ToJsonString(RegrasDeFicha.Json)).RootElement.Clone()));
                }

                await fichas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        foreach (var (guardada, patch) in alteradas)
        {
            await eventos.FichaAtualizadaAsync(guardada.Ficha, guardada.MestreId, patch, cancellationToken);
        }

        return Vazio.Valor;
    }

    private static int RelogioZero(JsonObject dados) =>
        dados["zeroPower"] is JsonObject z && z["clock"] is JsonValue v && v.TryGetValue<int>(out var n) ? n : 0;

    /// <summary>
    /// Um membro da campanha dá uma iguaria do Gourmet (Atlas Natural Fantasy, p. 150) à ficha de Fabula Ultima de um
    /// aliado: ela entra em <c>data.recipes.received</c> dele, sem mexer em mais nada. A ficha de quem recebe aplica a cura
    /// e os status quando o dono confirma (o máximo de HP e MP só a ficha sabe). O dono e o mestre recebem CharacterUpdated.
    /// </summary>
    public async Task<Resultado<Vazio>> ReceberIguariaAsync(
        Guid userId, Guid fichaId, IguariaRequest request, CancellationToken cancellationToken)
    {
        if (!IguariasRecebidas.Valida(request))
        {
            return ErrosDeFicha.IguariaInvalida;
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
                var receitas = dados["recipes"] as JsonObject ?? [];
                var recebidas = receitas["received"] as JsonArray ?? [];
                if (ficha.OwnerId == guardada.MestreId || dados["system"]?.GetValue<string>() != "fu"
                    || recebidas.Count >= IguariasRecebidas.Maximo)
                {
                    erro = ErrosDeFicha.FichaNaoAceitaIguaria;
                    return;
                }

                var efeitos = new JsonArray();
                foreach (var e in request.Effects)
                {
                    efeitos.Add(new JsonObject { ["effect"] = e.Effect, ["option"] = (e.Option ?? string.Empty).Trim() });
                }

                recebidas.Add(new JsonObject
                {
                    ["id"] = Guid.NewGuid().ToString(),
                    ["from"] = request.From.Trim(),
                    ["level"] = request.Level,
                    ["overMax"] = request.OverMax,
                    ["effects"] = efeitos,
                });
                receitas["received"] = recebidas;
                dados["recipes"] = receitas;
                if (RegrasDeFicha.Tamanho(dados) + RegrasDeFicha.Tamanho(JsonNode.Parse(ficha.Anotacoes)!.AsObject()) > RegrasDeFicha.DadosTamanhoMaximo)
                {
                    erro = ErrosDeFicha.DadosGrandesDemais;
                    return;
                }

                ficha.Atualizar(ficha.Nome, ficha.RetratoPath, dados.ToJsonString(RegrasDeFicha.Json), ficha.Anotacoes, relogio.GetUtcNow());
                await fichas.SalvarAlteracoesAsync(cancellationToken);
                var corpo = new JsonObject { ["data"] = new JsonObject { ["recipes"] = new JsonObject { ["received"] = recebidas.DeepClone() } } };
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
}
