using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Rolagens;
using RPGuild.Application.Comum;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Monta as rolagens e os pedidos de teste como saem nas respostas e nos eventos, com as regras de ocultação: a
/// rolagem oculta sem os valores para quem não é o mestre, e o pedido sem CD e sem sucesso para os jogadores. Os nomes
/// saem do <see cref="GlossarioDoContrato"/>.
/// </summary>
public sealed class RespostasDasRolagens(IStorageService storage)
{
    /// <summary>
    /// Só a rolagem oculta esconde os valores, e o mestre vê tudo (a oculta é sempre dele).
    /// </summary>
    public static bool PodeVerOsValores(Rolagem rolagem, Guid userId, Guid mestreId) =>
        rolagem.Visibilidade == VisibilidadeDaRolagem.Publica || userId == mestreId || userId == rolagem.UserId;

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
            rolagem.Teste is null ? null : JsonSerializer.Deserialize<TesteDaRolagemResponse>(rolagem.Teste, RegrasDeRolagem.Json),
            resultados.RootElement.Clone(),
            completa ? rolagem.Total : null,
            rolagem.CreatedAt);
    }

    /// <param name="completo">A versão do mestre, com a CD e o sucesso de cada chamado.</param>
    public PedidoDeTesteResponse Pedido(PedidoGuardado guardado, bool completo)
    {
        var pedido = guardado.Pedido;
        var chamados = pedido.Chamados
            .Where(c => guardado.Pessoas.ContainsKey(c.UserId))
            .Select(c =>
            {
                var pessoa = Pessoa(guardado.Pessoas[c.UserId]);
                int? total = c.RollId is { } rolagemId && guardado.Totais.TryGetValue(rolagemId, out var t) ? t : null;
                return new ChamadoResponse(
                    pessoa.UserId,
                    pessoa.Nome,
                    pessoa.Nick,
                    pessoa.AvatarUrl,
                    total is null ? null : new RolagemDoChamadoResponse(c.RollId!.Value, total.Value),
                    completo && pedido.Cd is { } cd && total is { } valor ? valor >= cd : null);
            })
            .OrderBy(c => c.Nome)
            .ThenBy(c => c.UserId)
            .ToList();

        return new PedidoDeTesteResponse(
            pedido.Id,
            JsonSerializer.Deserialize<TesteDoPedidoResponse>(pedido.Teste, RegrasDeRolagem.Json)!,
            pedido.Status.Texto(),
            chamados,
            completo ? pedido.Cd : null,
            pedido.CreatedAt,
            pedido.EncerradoEm);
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
            if (termo?["sides"] is { } lados)
            {
                var quantidade = termo["dice"]!.AsArray().Count(dado => dado?["exploded"]?.GetValue<bool>() != true);
                termos.Add(new JsonObject { ["sides"] = lados.GetValue<int>(), ["count"] = quantidade });
            }
        }

        return termos.ToJsonString();
    }
}
