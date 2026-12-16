using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Rolagens;
using RPGuild.Application.Comum;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Monta as rolagens e os pedidos de teste como saem nas respostas e nos eventos, com as regras de ocultação: a
/// rolagem oculta, escondida ou cega sem os valores para quem não pode vê-los (<see cref="PodeVerOsValores"/>), e o
/// pedido sem CD e sem sucesso para os jogadores. Os nomes
/// saem do <see cref="GlossarioDoContrato"/>.
/// </summary>
public sealed class RespostasDasRolagens(IStorageService storage)
{
    /// <summary>
    /// A pública e a revelada, todos veem. Quem rolou vê sempre. O mestre vê tudo, menos a cega (a resposta a um pedido
    /// cego), até quem rolou revelar.
    /// </summary>
    public static bool PodeVerOsValores(Rolagem rolagem, Guid userId, Guid mestreId) =>
        rolagem.Visibilidade == VisibilidadeDaRolagem.Publica
        || rolagem.Revelada
        || userId == rolagem.UserId
        || (userId == mestreId && rolagem.Visibilidade != VisibilidadeDaRolagem.CegaMestre);

    public PessoaDaCampanhaResponse Pessoa(PessoaGuardada pessoa) =>
        new(pessoa.Id, pessoa.Nome, pessoa.Nick, pessoa.AvatarPath is null ? null : storage.ObterUrlPublica(pessoa.AvatarPath));

    /// <param name="completa">Com os valores. Sem eles, os resultados viram só <c>[{sides, count}]</c> e o total, null.</param>
    public RolagemResponse Rolagem(RolagemGuardada guardada, bool completa)
    {
        var (rolagem, autor) = (guardada.Rolagem, guardada.Autor);
        using var resultados = JsonDocument.Parse(completa ? rolagem.Resultados : SoOsDados(rolagem.Resultados));
        return new RolagemResponse(
            rolagem.Id,
            rolagem.CampaignId,
            Pessoa(autor),
            rolagem.PersonagemNome is null ? null : new PersonagemDaRolagemResponse(rolagem.CharacterId, rolagem.PersonagemNome),
            rolagem.Origem.Texto(),
            rolagem.Descricao,
            rolagem.Formula,
            rolagem.FormulaFinal,
            rolagem.Modo.Texto(),
            rolagem.Visibilidade.Texto(),
            Teste(rolagem.Teste, completa),
            resultados.RootElement.Clone(),
            completa ? rolagem.Total : null,
            rolagem.CreatedAt,
            rolagem.ReveladaEm);
    }

    private static TesteDaRolagemResponse? Teste(string? json, bool completa)
    {
        var teste = json is null ? null : JsonSerializer.Deserialize<TesteDaRolagemResponse>(json, RegrasDeRolagem.Json);
        return completa ? teste : teste?.SemValores();
    }

    /// <summary>
    /// Se o chamado passou na CD que só o mestre vê. No Fabula Ultima (DL escondida), Critical sempre passa e Fumble sempre
    /// falha; no Group Check e na Iniciativa, null (o front soma os apoios do líder).
    /// </summary>
    private static bool? Passou(TesteDoPedidoResponse doPedido, TesteDaRolagemResponse? teste, int total, int cd)
    {
        if (doPedido.Tipo != CheckDoFabulaUltima.Tipo)
        {
            return total >= cd;
        }

        if (doPedido.Grupo is not null)
        {
            return null;
        }

        return teste?.Critical == true || (teste?.Fumble != true && total >= cd);
    }

    /// <param name="completo">A versão do mestre, com a CD e o sucesso de cada chamado.</param>
    public PedidoDeTesteResponse Pedido(PedidoGuardado guardado, bool completo)
    {
        var pedido = guardado.Pedido;
        var testeDoPedido = JsonSerializer.Deserialize<TesteDoPedidoResponse>(pedido.Teste, RegrasDeRolagem.Json)!;
        var chamados = pedido.Chamados
            .Where(c => guardado.Pessoas.ContainsKey(c.UserId))
            .Select(c =>
            {
                var pessoa = Pessoa(guardado.Pessoas[c.UserId]);
                var rolou = c.RollId is { } rolagemId && guardado.Totais.ContainsKey(rolagemId);
                int? total = null;
                TesteDaRolagemResponse? teste = null;
                if (rolou && guardado.Totais[c.RollId!.Value] is var t && VeOTotal(t, completo))
                {
                    total = t.Total;
                    teste = t.Teste is null ? null : JsonSerializer.Deserialize<TesteDaRolagemResponse>(t.Teste, RegrasDeRolagem.Json);
                }

                return new ChamadoResponse(
                    pessoa.UserId,
                    pessoa.Nome,
                    pessoa.Nick,
                    pessoa.AvatarUrl,
                    rolou ? new RolagemDoChamadoResponse(c.RollId!.Value, total, teste, guardado.Totais[c.RollId!.Value].Personagem) : null,
                    completo && pedido.Cd is { } cd && total is { } valor ? Passou(testeDoPedido, teste, valor, cd) : null);
            })
            .OrderBy(c => c.Nome)
            .ThenBy(c => c.UserId)
            .ToList();

        return new PedidoDeTesteResponse(
            pedido.Id,
            testeDoPedido,
            pedido.Status.Texto(),
            chamados,
            completo ? pedido.Cd : null,
            pedido.Cego,
            pedido.CreatedAt,
            pedido.EncerradoEm);
    }

    /// <summary>
    /// O total de um chamado no card do pedido: a mesa vê o da resposta pública ou revelada; o mestre, também o da
    /// escondida. A cega só aparece depois de revelada. Quem rolou vê o próprio valor na rolagem, não aqui.
    /// </summary>
    private static bool VeOTotal(TotalDoChamado total, bool mestre) =>
        total.Visibilidade == VisibilidadeDaRolagem.Publica
        || total.Revelada
        || (mestre && total.Visibilidade != VisibilidadeDaRolagem.CegaMestre);

    /// <summary>
    /// De cada termo de dado, só os lados e quantos dados a fórmula pediu (as explosões não contam: elas revelariam o
    /// resultado). Os números da fórmula ficam de fora: já estão na fórmula final.
    /// </summary>
    private static string SoOsDados(string resultados)
    {
        var termos = new JsonArray();
        foreach (var termo in JsonNode.Parse(resultados)!.AsArray())
        {
            if (termo?["sides"] is { } lados)
            {
                var quantidade = termo["dice"]!.AsArray().Count(dado => dado?["exploded"]?.GetValue<bool>() != true);
                var resumo = new JsonObject { ["sides"] = lados.GetValue<int>(), ["count"] = quantidade };

                // Os dados de bônus e de penalidade já estão na fórmula final: o 3D precisa deles para lançar as dezenas.
                foreach (var extra in new[] { "bonusDice", "penaltyDice" })
                {
                    if (termo[extra] is { } valor)
                    {
                        resumo[extra] = valor.GetValue<int>();
                    }
                }

                termos.Add(resumo);
            }
        }

        return termos.ToJsonString();
    }
}
