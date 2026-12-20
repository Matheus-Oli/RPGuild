using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Materiais;

namespace RPGuild.Application.Materiais;

/// <summary>
/// O estoque de materiais da campanha de Fabula Ultima (Atlas Natural Fantasy, passo 15). Todos da campanha leem; só o
/// mestre cria, edita, apaga e move materiais entre o estoque e a ficha de um jogador (nos dois sentidos). Cada mudança
/// empurra o MaterialsChanged; a ficha mexida recebe o CharacterUpdated.
/// </summary>
public sealed class MateriaisService(
    IMateriaisRepository materiais,
    IFichaRepository fichas,
    AcessoACampanha acessos,
    EventosDeMateriais eventosDeMateriais,
    EventosDaFicha eventosDaFicha,
    ITransacao transacao,
    TimeProvider relogio)
{
    public async Task<Resultado<List<MaterialResponse>>> ListarAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return (await materiais.EstoqueAsync(campanhaId, cancellationToken)).Select(Resposta).ToList();
    }

    public async Task<Resultado<MaterialResponse>> CriarAsync(
        Guid userId, Guid campanhaId, SalvarMaterialRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (await materiais.ContarAsync(campanhaId, cancellationToken) >= 200)
        {
            return ErrosDeMateriais.PedidoInvalido("O estoque já tem materiais demais: apague os que acabaram.");
        }

        var material = MaterialDaCampanha.Criar(
            campanhaId,
            request.Nome!.Trim(),
            request.ValorUnitario!.Value,
            request.Quantidade!.Value,
            (request.Nota ?? string.Empty).Trim(),
            relogio.GetUtcNow());
        await materiais.AdicionarAsync(material, cancellationToken);
        await materiais.SalvarAlteracoesAsync(cancellationToken);
        await eventosDeMateriais.EstoqueAsync(campanhaId, material.Id, AcoesNoEstoque.Criado, cancellationToken);
        return Resposta(material);
    }

    public async Task<Resultado<MaterialResponse>> EditarAsync(
        Guid userId, Guid campanhaId, Guid materialId, SalvarMaterialRequest request, CancellationToken cancellationToken)
    {
        var resultado = await AlterarAsync(
            userId,
            campanhaId,
            materialId,
            m => m.Editar(
                request.Nome!.Trim(),
                request.ValorUnitario!.Value,
                request.Quantidade!.Value,
                (request.Nota ?? string.Empty).Trim(),
                relogio.GetUtcNow()),
            cancellationToken);
        if (resultado.Sucesso)
        {
            await eventosDeMateriais.EstoqueAsync(campanhaId, materialId, AcoesNoEstoque.Alterado, cancellationToken);
        }

        return resultado;
    }

    public async Task<Resultado<Vazio>> ApagarAsync(Guid userId, Guid campanhaId, Guid materialId, CancellationToken cancellationToken)
    {
        var resultado = await AlterarAsync(userId, campanhaId, materialId, materiais.Remover, cancellationToken);
        if (!resultado.Sucesso)
        {
            return resultado.Erro!;
        }

        await eventosDeMateriais.EstoqueAsync(campanhaId, materialId, AcoesNoEstoque.Excluido, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Estoque → ficha: tira unidades do estoque e soma ao material da ficha (mesmo nome e valor) ou cria o material.
    /// </summary>
    public async Task<Resultado<Vazio>> DarAsync(
        Guid userId, Guid campanhaId, Guid materialId, DarMaterialRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var quantidade = request.Quantidade!.Value;
        Erro? erro = null;
        FichaGuardada? guardada = null;
        System.Text.Json.JsonElement patch = default;
        await transacao.ExecutarAsync(
            async () =>
            {
                (guardada, var dados, erro) = await FichaDeJogadorAsync(campanhaId, request.FichaId!.Value, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                var material = await materiais.BuscarParaAlterarAsync(campanhaId, materialId, cancellationToken);
                if (material is null)
                {
                    erro = ErrosDeMateriais.MaterialNaoEncontrado;
                    return;
                }

                if (material.Quantidade < quantidade)
                {
                    erro = ErrosDeMateriais.EstoqueInsuficiente;
                    return;
                }

                var lista = MateriaisNaFicha.Lista(dados!);
                if (!MateriaisNaFicha.Somar(lista, material.Nome, material.ValorUnitario, material.Nota, quantidade))
                {
                    erro = ErrosDeMateriais.LimiteDeMateriaisNaFicha;
                    return;
                }

                dados!["materials"] = lista;
                material.MudarQuantidade(material.Quantidade - quantidade, relogio.GetUtcNow());
                erro = await GravarFichaAsync(guardada!, dados, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                patch = MateriaisNaFicha.ComoElemento(new JsonObject { ["data"] = new JsonObject { ["materials"] = lista.DeepClone() } });
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventosDaFicha.FichaAtualizadaAsync(guardada!.Ficha, guardada.MestreId, patch, cancellationToken);
        await eventosDeMateriais.EstoqueAsync(campanhaId, materialId, AcoesNoEstoque.Movido, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Ficha → estoque: tira unidades de um material da ficha e soma ao estoque (mesmo nome e valor) ou cria o material.
    /// </summary>
    public async Task<Resultado<Vazio>> RecolherAsync(
        Guid userId, Guid campanhaId, RecolherMaterialRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var quantidade = request.Quantidade!.Value;
        Erro? erro = null;
        FichaGuardada? guardada = null;
        System.Text.Json.JsonElement patch = default;
        Guid? materialId = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                (guardada, var dados, erro) = await FichaDeJogadorAsync(campanhaId, request.FichaId!.Value, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                var lista = MateriaisNaFicha.Lista(dados!);
                var daFicha = MateriaisNaFicha.PorId(lista, request.MaterialId!);
                if (daFicha is null || MateriaisNaFicha.Inteiro(daFicha["qty"]) < quantidade)
                {
                    erro = ErrosDeMateriais.MaterialInsuficienteNaFicha;
                    return;
                }

                var nome = MateriaisNaFicha.Texto(daFicha["name"]);
                var valor = MateriaisNaFicha.Inteiro(daFicha["value"]);
                var nota = MateriaisNaFicha.Texto(daFicha["note"]);
                var agora = relogio.GetUtcNow();
                var igual = await materiais.IgualParaAlterarAsync(campanhaId, nome, valor, cancellationToken);
                if (igual is not null)
                {
                    if (igual.Quantidade + quantidade > MaterialDaCampanha.QuantidadeMaxima)
                    {
                        erro = ErrosDeMateriais.QuantidadeInvalida;
                        return;
                    }

                    igual.MudarQuantidade(igual.Quantidade + quantidade, agora);
                    materialId = igual.Id;
                }
                else
                {
                    var novo = MaterialDaCampanha.Criar(campanhaId, nome, valor, quantidade, nota, agora);
                    await materiais.AdicionarAsync(novo, cancellationToken);
                    materialId = novo.Id;
                }

                MateriaisNaFicha.Tirar(lista, request.MaterialId!, quantidade);
                dados!["materials"] = lista;
                erro = await GravarFichaAsync(guardada!, dados, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                patch = MateriaisNaFicha.ComoElemento(new JsonObject { ["data"] = new JsonObject { ["materials"] = lista.DeepClone() } });
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventosDaFicha.FichaAtualizadaAsync(guardada!.Ficha, guardada.MestreId, patch, cancellationToken);
        await eventosDeMateriais.EstoqueAsync(campanhaId, materialId, AcoesNoEstoque.Movido, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// A ficha de Fabula Ultima de um jogador desta campanha, travada, com o <c>data</c> lido. Erro se não é.
    /// </summary>
    internal static async Task<(FichaGuardada?, JsonObject?, Erro?)> FichaDeJogadorAsync(
        IFichaRepository fichas, Guid campanhaId, Guid fichaId, CancellationToken cancellationToken)
    {
        var guardada = await fichas.BuscarParaAlterarAsync(fichaId, cancellationToken);
        if (guardada is null || guardada.Ficha.CampaignId != campanhaId)
        {
            return (null, null, ErrosDeMateriais.FichaNaoEncontrada);
        }

        var dados = JsonNode.Parse(guardada.Ficha.Dados)!.AsObject();
        if (guardada.Ficha.OwnerId == guardada.MestreId || dados["system"]?.GetValue<string>() != "fu")
        {
            return (null, null, ErrosDeMateriais.FichaDeNpc);
        }

        return (guardada, dados, null);
    }

    /// <summary>
    /// Grava o <c>data</c> na ficha (confere o tamanho). Devolve o erro, ou null.
    /// </summary>
    internal static async Task<Erro?> GravarFichaAsync(
        IFichaRepository fichas, TimeProvider relogio, FichaGuardada guardada, JsonObject dados, CancellationToken cancellationToken)
    {
        var ficha = guardada.Ficha;
        if (RegrasDeFicha.Tamanho(dados) + RegrasDeFicha.Tamanho(JsonNode.Parse(ficha.Anotacoes)!.AsObject()) > RegrasDeFicha.DadosTamanhoMaximo)
        {
            return ErrosDeMateriais.FichaGrandeDemais;
        }

        ficha.Atualizar(ficha.Nome, ficha.RetratoPath, dados.ToJsonString(RegrasDeFicha.Json), ficha.Anotacoes, relogio.GetUtcNow());
        await fichas.SalvarAlteracoesAsync(cancellationToken);
        return null;
    }

    private Task<(FichaGuardada?, JsonObject?, Erro?)> FichaDeJogadorAsync(Guid campanhaId, Guid fichaId, CancellationToken cancellationToken) =>
        FichaDeJogadorAsync(fichas, campanhaId, fichaId, cancellationToken);

    private Task<Erro?> GravarFichaAsync(FichaGuardada guardada, JsonObject dados, CancellationToken cancellationToken) =>
        GravarFichaAsync(fichas, relogio, guardada, dados, cancellationToken);

    // Só o mestre, numa campanha de Fabula Ultima; o material travado durante a mudança.
    private async Task<Resultado<MaterialResponse>> AlterarAsync(
        Guid userId, Guid campanhaId, Guid materialId, Action<MaterialDaCampanha> mudar, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        MaterialDaCampanha? material = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                material = await materiais.BuscarParaAlterarAsync(campanhaId, materialId, cancellationToken);
                if (material is null)
                {
                    return;
                }

                mudar(material);
                await materiais.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        return material is null ? ErrosDeMateriais.MaterialNaoEncontrado : Resposta(material);
    }

    internal static Resultado<Campanha> Conferir(Resultado<Campanha> acesso) =>
        acesso.Sucesso && acesso.Valor!.SystemId != RegrasDeMateriais.SistemaFabulaUltima ? ErrosDeMateriais.SoNoFabulaUltima : acesso;

    private static MaterialResponse Resposta(MaterialDaCampanha m) =>
        new(m.Id, m.Nome, m.ValorUnitario, m.Quantidade, m.Nota, m.UpdatedAt);
}
