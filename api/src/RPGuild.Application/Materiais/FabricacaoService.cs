using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Domain.Materiais;

namespace RPGuild.Application.Materiais;

/// <summary>
/// A fabricação de itens raros do Atlas Natural Fantasy (Fabula Ultima, passo 15, regra opcional da mesa). O dono da
/// ficha pede (esboço, materiais da ficha, quem fabrica); o mestre aprova ou recusa. Só a aprovação mexe na ficha: os
/// materiais usados saem (por inteiro, a sobra se perde), o zenit do artesão NPC é descontado (10% do custo) e o item
/// entra na mochila com a nota "Fabricado com ...". A regra do teto de custo (60 × maior nível) só avisa, no front.
/// </summary>
public sealed class FabricacaoService(
    IMateriaisRepository materiais,
    IFichaRepository fichas,
    AcessoACampanha acessos,
    EventosDeMateriais eventosDeMateriais,
    EventosDaFicha eventosDaFicha,
    ITransacao transacao,
    TimeProvider relogio)
{
    private static readonly string[] TiposDeItem = ["weapon", "armor", "shield", "accessory", "other"];

    public async Task<Resultado<List<PedidoResponse>>> ListarAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = MateriaisService.Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestre = acesso.Valor!.OwnerId == userId;
        var lista = await materiais.PedidosAsync(campanhaId, mestre ? null : userId, mestre ? 100 : 50, cancellationToken);
        return lista.Select(Resposta).ToList();
    }

    public async Task<Resultado<PedidoResponse>> CriarAsync(
        Guid userId, Guid fichaId, CriarPedidoRequest request, CancellationToken cancellationToken)
    {
        var guardada = await fichas.BuscarAsync(fichaId, cancellationToken);
        if (guardada is null)
        {
            return ErrosDeMateriais.FichaNaoEncontrada;
        }

        var campanhaId = guardada.Ficha.CampaignId;
        var acesso = MateriaisService.Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (guardada.Ficha.OwnerId != userId)
        {
            return acesso.Valor!.OwnerId == userId ? ErrosDeMateriais.SoODono : ErrosDeMateriais.FichaNaoEncontrada;
        }

        var dados = JsonNode.Parse(guardada.Ficha.Dados)!.AsObject();
        if (guardada.Ficha.OwnerId == guardada.MestreId || dados["system"]?.GetValue<string>() != "fu")
        {
            return ErrosDeMateriais.FichaDeNpc;
        }

        var itens = LerItens(request.Itens!.Value, out var custo, out var nomeDoItem, out var erroDoItem);
        if (itens is null)
        {
            return erroDoItem!;
        }

        var tipo = request.TipoDeArtesao!;
        var taxa = RegrasDeMateriais.TaxaDoArtesao(tipo, custo);
        var usados = UsarMateriais(MateriaisNaFicha.Lista(dados), request.Materiais!, out var erroDosMateriais);
        if (usados is null)
        {
            return erroDosMateriais!;
        }

        var valor = usados.Sum(m => (long)m.ValorUnitario * m.Quantidade);
        if (valor < custo)
        {
            return ErrosDeMateriais.PedidoInvalido($"Os materiais valem {valor} zênites e o esboço custa {custo}: faltam {custo - valor}.");
        }

        if (MateriaisNaFicha.Inteiro(dados["inventory"]?["zenit"]) < taxa)
        {
            return ErrosDeMateriais.PedidoInvalido($"O artesão cobra {taxa} zênites e a ficha não tem esses zênites.");
        }

        if (await materiais.PendentesDaFichaAsync(fichaId, cancellationToken) >= RegrasDeMateriais.MaximoDePedidosPendentes)
        {
            return ErrosDeMateriais.MuitosPedidos;
        }

        var pedido = PedidoDeFabricacao.Criar(
            campanhaId,
            fichaId,
            userId,
            nomeDoItem,
            custo,
            tipo,
            (request.NotaDoArtesao ?? string.Empty).Trim(),
            taxa,
            JsonSerializer.Serialize(usados),
            itens.ToJsonString(RegrasDeFicha.Json),
            (request.Nota ?? string.Empty).Trim(),
            relogio.GetUtcNow());
        await materiais.AdicionarPedidoAsync(pedido, cancellationToken);
        await materiais.SalvarAlteracoesAsync(cancellationToken);
        await eventosDeMateriais.PedidoAsync(campanhaId, pedido.Id, AcoesNoPedido.Criado, cancellationToken);
        return Resposta(new PedidoDaLista(pedido, guardada.Ficha.Nome, guardada.Dono.Nome));
    }

    /// <summary>
    /// O mestre aprova: confere tudo de novo na ficha, tira os materiais e o zenit do artesão e põe o item na mochila.
    /// </summary>
    public async Task<Resultado<Vazio>> AprovarAsync(Guid userId, Guid campanhaId, Guid pedidoId, CancellationToken cancellationToken)
    {
        var acesso = MateriaisService.Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        Erro? erro = null;
        FichaGuardada? guardada = null;
        JsonElement patch = default;
        await transacao.ExecutarAsync(
            async () =>
            {
                var pedido = await materiais.BuscarPedidoParaAlterarAsync(campanhaId, pedidoId, cancellationToken);
                if (pedido is null)
                {
                    erro = ErrosDeMateriais.PedidoNaoEncontrado;
                    return;
                }

                if (!pedido.EstaPendente)
                {
                    erro = ErrosDeMateriais.PedidoJaDecidido;
                    return;
                }

                (guardada, var dados, erro) = await MateriaisService.FichaDeJogadorAsync(fichas, campanhaId, pedido.CharacterId, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                var lista = MateriaisNaFicha.Lista(dados!);
                var pedidos = JsonSerializer.Deserialize<List<MaterialUsadoResponse>>(pedido.Materiais) ?? [];
                long valor = 0;
                foreach (var usado in pedidos)
                {
                    var daFicha = MateriaisNaFicha.PorId(lista, usado.Id);
                    if (daFicha is null || MateriaisNaFicha.Inteiro(daFicha["qty"]) < usado.Quantidade)
                    {
                        erro = ErrosDeMateriais.NaoDaParaAprovar($"A ficha não tem mais {usado.Quantidade}× {usado.Nome}.");
                        return;
                    }

                    valor += (long)MateriaisNaFicha.Inteiro(daFicha["value"]) * usado.Quantidade;
                }

                if (valor < pedido.Custo)
                {
                    erro = ErrosDeMateriais.NaoDaParaAprovar($"Os materiais agora valem {valor} zênites e o esboço custa {pedido.Custo}.");
                    return;
                }

                var inventario = dados!["inventory"] as JsonObject ?? [];
                var zenit = MateriaisNaFicha.Inteiro(inventario["zenit"]);
                if (zenit < pedido.Taxa)
                {
                    erro = ErrosDeMateriais.NaoDaParaAprovar($"O artesão cobra {pedido.Taxa} zênites e a ficha só tem {zenit}.");
                    return;
                }

                foreach (var usado in pedidos)
                {
                    MateriaisNaFicha.Tirar(lista, usado.Id, usado.Quantidade);
                }

                var itens = inventario["items"] as JsonArray ?? [];
                var novos = JsonNode.Parse(pedido.Itens)!.AsArray();
                var nota = "Fabricado com " + string.Join(", ", pedidos.Select(m => $"{m.Quantidade}× {m.Nome}")) + ".";
                var ids = new Dictionary<string, string>();
                foreach (var item in novos.OfType<JsonObject>())
                {
                    ids[MateriaisNaFicha.Texto(item["id"])] = Guid.NewGuid().ToString();
                }

                var primeiro = true;
                foreach (var item in novos.OfType<JsonObject>().ToList())
                {
                    var antigo = MateriaisNaFicha.Texto(item["id"]);
                    item["id"] = ids[antigo];
                    if (item["custom"]?["pair"] is JsonValue par && par.TryGetValue<string>(out var outro) && ids.TryGetValue(outro, out var novoPar))
                    {
                        item["custom"]!["pair"] = novoPar;
                    }

                    if (primeiro)
                    {
                        var existente = MateriaisNaFicha.Texto(item["notes"]).Trim();
                        item["notes"] = existente.Length == 0 ? nota : $"{existente} {nota}";
                        primeiro = false;
                    }

                    novos.Remove(item);
                    itens.Add(item);
                }

                inventario["items"] = itens;
                inventario["zenit"] = zenit - pedido.Taxa;
                dados["inventory"] = inventario;
                dados["materials"] = lista;
                pedido.Aprovar(relogio.GetUtcNow());
                erro = await MateriaisService.GravarFichaAsync(fichas, relogio, guardada!, dados, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                await materiais.SalvarAlteracoesAsync(cancellationToken);
                patch = MateriaisNaFicha.ComoElemento(new JsonObject
                {
                    ["data"] = new JsonObject
                    {
                        ["materials"] = lista.DeepClone(),
                        ["inventory"] = new JsonObject { ["zenit"] = zenit - pedido.Taxa, ["items"] = itens.DeepClone() },
                    },
                });
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventosDaFicha.FichaAtualizadaAsync(guardada!.Ficha, guardada.MestreId, patch, cancellationToken);
        await eventosDeMateriais.PedidoAsync(campanhaId, pedidoId, AcoesNoPedido.Aprovado, cancellationToken);
        return Vazio.Valor;
    }

    public Task<Resultado<Vazio>> RecusarAsync(
        Guid userId, Guid campanhaId, Guid pedidoId, RecusarPedidoRequest request, CancellationToken cancellationToken) =>
        DecidirSemMexerNaFichaAsync(userId, campanhaId, pedidoId, mestre: true, (request.Nota ?? string.Empty).Trim(), cancellationToken);

    /// <summary>
    /// O dono cancela o pedido que ainda está pendente.
    /// </summary>
    public Task<Resultado<Vazio>> CancelarAsync(Guid userId, Guid campanhaId, Guid pedidoId, CancellationToken cancellationToken) =>
        DecidirSemMexerNaFichaAsync(userId, campanhaId, pedidoId, mestre: false, string.Empty, cancellationToken);

    private async Task<Resultado<Vazio>> DecidirSemMexerNaFichaAsync(
        Guid userId, Guid campanhaId, Guid pedidoId, bool mestre, string nota, CancellationToken cancellationToken)
    {
        var acesso = MateriaisService.Conferir(
            mestre
                ? await acessos.DeMestreAsync(userId, campanhaId, cancellationToken)
                : await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        Erro? erro = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var pedido = await materiais.BuscarPedidoParaAlterarAsync(campanhaId, pedidoId, cancellationToken);
                if (pedido is null || (!mestre && pedido.RequesterId != userId))
                {
                    erro = ErrosDeMateriais.PedidoNaoEncontrado;
                    return;
                }

                if (!pedido.EstaPendente)
                {
                    erro = ErrosDeMateriais.PedidoJaDecidido;
                    return;
                }

                // Cancelado pelo dono = recusado sem nota (o front mostra "cancelado" ao dono, que não vê a lista inteira).
                pedido.Recusar(mestre ? nota : "Cancelado pelo jogador.", relogio.GetUtcNow());
                await materiais.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventosDeMateriais.PedidoAsync(
            campanhaId, pedidoId, mestre ? AcoesNoPedido.Recusado : AcoesNoPedido.Cancelado, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Confere os materiais pedidos contra a ficha (existem, quantidade de sobra, sem repetir). Devolve o que foi usado,
    /// ou null com o erro.
    /// </summary>
    private static List<MaterialUsadoResponse>? UsarMateriais(
        JsonArray lista, IReadOnlyList<MaterialDoPedidoRequest> pedidos, out Erro? erro)
    {
        erro = null;
        var usados = new List<MaterialUsadoResponse>();
        foreach (var pedido in pedidos)
        {
            var id = pedido.Id!;
            var daFicha = MateriaisNaFicha.PorId(lista, id);
            if (daFicha is null || usados.Any(u => u.Id == id))
            {
                erro = ErrosDeMateriais.PedidoInvalido("Um dos materiais não está na ficha (ou foi escolhido duas vezes).");
                return null;
            }

            if (MateriaisNaFicha.Inteiro(daFicha["qty"]) < pedido.Quantidade!.Value)
            {
                erro = ErrosDeMateriais.MaterialInsuficienteNaFicha;
                return null;
            }

            usados.Add(new MaterialUsadoResponse(
                id, MateriaisNaFicha.Texto(daFicha["name"]), MateriaisNaFicha.Inteiro(daFicha["value"]), pedido.Quantidade!.Value));
        }

        return usados;
    }

    /// <summary>
    /// Confere o esboço: um ou dois itens (a segunda forma de uma arma mutável), cada um com nome, custo, tipo e a marca de
    /// Rare Item ou de arma personalizada. O custo do pedido é o do primeiro item.
    /// </summary>
    private static JsonArray? LerItens(JsonElement bruto, out int custo, out string nome, out Erro? erro)
    {
        custo = 0;
        nome = string.Empty;
        erro = null;
        var itens = JsonNode.Parse(bruto.GetRawText())!.AsArray();
        if (itens.Count is < 1 or > RegrasDeMateriais.PedidoItensMaximo || itens.Any(i => i is not JsonObject))
        {
            erro = ErrosDeMateriais.PedidoInvalido("O esboço tem um item (dois numa arma mutável).");
            return null;
        }

        foreach (var item in itens.OfType<JsonObject>())
        {
            if (item.ToJsonString(RegrasDeFicha.Json).Length > RegrasDeMateriais.PedidoItemTamanhoMaximo
                || string.IsNullOrWhiteSpace(MateriaisNaFicha.Texto(item["name"]))
                || !TiposDeItem.Contains(MateriaisNaFicha.Texto(item["kind"]))
                || string.IsNullOrWhiteSpace(MateriaisNaFicha.Texto(item["id"])))
            {
                erro = ErrosDeMateriais.PedidoInvalido("O item do esboço está incompleto ou grande demais.");
                return null;
            }
        }

        var primeiro = (JsonObject)itens[0]!;
        if (primeiro["rare"] is null && primeiro["custom"] is null)
        {
            erro = ErrosDeMateriais.PedidoInvalido("A fabricação é de itens raros (ou armas personalizadas).");
            return null;
        }

        custo = MateriaisNaFicha.Inteiro(primeiro["cost"]);
        nome = MateriaisNaFicha.Texto(primeiro["name"]).Trim();
        if (custo <= 0)
        {
            erro = ErrosDeMateriais.PedidoInvalido("O esboço precisa de um custo.");
            return null;
        }

        return itens;
    }

    private static PedidoResponse Resposta(PedidoDaLista l)
    {
        var p = l.Pedido;
        return new PedidoResponse(
            p.Id,
            p.CharacterId,
            l.FichaNome,
            l.DonoNome,
            p.NomeDoItem,
            p.Custo,
            p.TipoDeArtesao,
            p.NotaDoArtesao,
            p.Taxa,
            JsonSerializer.Deserialize<List<MaterialUsadoResponse>>(p.Materiais) ?? [],
            JsonDocument.Parse(p.Itens).RootElement.Clone(),
            p.Nota,
            p.Status,
            p.NotaDaDecisao,
            p.CreatedAt,
            p.DecidedAt);
    }
}
