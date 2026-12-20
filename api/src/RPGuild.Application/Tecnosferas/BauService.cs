using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Application.Materiais;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Tecnosferas;

namespace RPGuild.Application.Tecnosferas;

/// <summary>
/// O baú de tecnosferas do grupo (Atlas Techno Fantasy, passo 16). Todos da campanha leem; só o mestre cria, edita e
/// apaga esferas do baú. O mestre passa uma esfera para qualquer ficha de jogador, e cada jogador pega (e guarda) esferas
/// na própria ficha. Cada mudança empurra o TechnospheresChanged; a ficha mexida recebe o CharacterUpdated.
/// </summary>
public sealed class BauService(
    IBauRepository bau,
    IFichaRepository fichas,
    AcessoACampanha acessos,
    EventosDeTecnosferas eventosDoBau,
    EventosDaFicha eventosDaFicha,
    ITransacao transacao,
    TimeProvider relogio)
{
    public async Task<Resultado<List<EsferaResponse>>> ListarAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = MateriaisService.Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return (await bau.ListarAsync(campanhaId, cancellationToken)).Select(Resposta).ToList();
    }

    public async Task<Resultado<EsferaResponse>> CriarAsync(
        Guid userId, Guid campanhaId, SalvarEsferaRequest request, CancellationToken cancellationToken)
    {
        var acesso = MateriaisService.Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (request.Tipo is null || !RegrasDeTecnosferas.Tipos.Contains(request.Tipo))
        {
            return ErrosDeTecnosferas.Invalida("O tipo é mnemosphere ou hoplosphere.");
        }

        var problema = RegrasDeTecnosferas.ProblemaNosDados(request.Tipo, request.Dados!.Value);
        if (problema is not null)
        {
            return ErrosDeTecnosferas.Invalida(problema);
        }

        if (await bau.ContarAsync(campanhaId, cancellationToken) >= RegrasDeTecnosferas.MaximoNoBau)
        {
            return ErrosDeTecnosferas.BauCheio;
        }

        var esfera = EsferaDoBau.Criar(
            campanhaId, request.Tipo, request.Nome!.Trim(), request.Dados!.Value.GetRawText(), relogio.GetUtcNow());
        await bau.AdicionarAsync(esfera, cancellationToken);
        await bau.SalvarAlteracoesAsync(cancellationToken);
        await eventosDoBau.BauAsync(campanhaId, esfera.Id, AcoesNoBau.Criada, cancellationToken);
        return Resposta(esfera);
    }

    public async Task<Resultado<EsferaResponse>> EditarAsync(
        Guid userId, Guid campanhaId, Guid esferaId, SalvarEsferaRequest request, CancellationToken cancellationToken)
    {
        var acesso = MateriaisService.Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        Erro? erro = null;
        EsferaDoBau? esfera = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                esfera = await bau.BuscarParaAlterarAsync(campanhaId, esferaId, cancellationToken);
                if (esfera is null)
                {
                    erro = ErrosDeTecnosferas.EsferaNaoEncontrada;
                    return;
                }

                var problema = RegrasDeTecnosferas.ProblemaNosDados(esfera.Tipo, request.Dados!.Value);
                if (problema is not null)
                {
                    erro = ErrosDeTecnosferas.Invalida(problema);
                    return;
                }

                esfera.Editar(request.Nome!.Trim(), request.Dados!.Value.GetRawText(), relogio.GetUtcNow());
                await bau.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventosDoBau.BauAsync(campanhaId, esferaId, AcoesNoBau.Alterada, cancellationToken);
        return Resposta(esfera!);
    }

    public async Task<Resultado<Vazio>> ApagarAsync(Guid userId, Guid campanhaId, Guid esferaId, CancellationToken cancellationToken)
    {
        var acesso = MateriaisService.Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var achou = false;
        await transacao.ExecutarAsync(
            async () =>
            {
                var esfera = await bau.BuscarParaAlterarAsync(campanhaId, esferaId, cancellationToken);
                if (esfera is null)
                {
                    return;
                }

                achou = true;
                bau.Remover(esfera);
                await bau.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (!achou)
        {
            return ErrosDeTecnosferas.EsferaNaoEncontrada;
        }

        await eventosDoBau.BauAsync(campanhaId, esferaId, AcoesNoBau.Excluida, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Baú → ficha: tira a esfera do baú e põe na ficha (com um id novo). O mestre pega para qualquer ficha de jogador;
    /// um jogador, só para a própria.
    /// </summary>
    public async Task<Resultado<Vazio>> PegarAsync(
        Guid userId, Guid campanhaId, Guid esferaId, PegarEsferaRequest request, CancellationToken cancellationToken)
    {
        var acesso = MateriaisService.Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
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
                (guardada, var dados, erro) = await MateriaisService.FichaDeJogadorAsync(
                    fichas, campanhaId, request.FichaId!.Value, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                if (guardada!.Ficha.OwnerId != userId && acesso.Valor!.OwnerId != userId)
                {
                    erro = ErrosDeTecnosferas.SoODono;
                    return;
                }

                var esfera = await bau.BuscarParaAlterarAsync(campanhaId, esferaId, cancellationToken);
                if (esfera is null)
                {
                    erro = ErrosDeTecnosferas.EsferaNaoEncontrada;
                    return;
                }

                if (!TecnosferasNaFicha.Adicionar(dados!, esfera))
                {
                    erro = ErrosDeTecnosferas.FichaCheia;
                    return;
                }

                bau.Remover(esfera);
                erro = await MateriaisService.GravarFichaAsync(fichas, relogio, guardada, dados!, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                patch = PatchDaFicha(dados!);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventosDaFicha.FichaAtualizadaAsync(guardada!.Ficha, guardada.MestreId, patch, cancellationToken);
        await eventosDoBau.BauAsync(campanhaId, esferaId, AcoesNoBau.Movida, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Ficha → baú: tira a esfera da ficha (e dos encaixes dela) e guarda no baú.
    /// </summary>
    public async Task<Resultado<Vazio>> GuardarAsync(
        Guid userId, Guid campanhaId, GuardarEsferaRequest request, CancellationToken cancellationToken)
    {
        var acesso = MateriaisService.Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        Erro? erro = null;
        FichaGuardada? guardada = null;
        JsonElement patch = default;
        Guid? esferaId = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                (guardada, var dados, erro) = await MateriaisService.FichaDeJogadorAsync(
                    fichas, campanhaId, request.FichaId!.Value, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                if (guardada!.Ficha.OwnerId != userId && acesso.Valor!.OwnerId != userId)
                {
                    erro = ErrosDeTecnosferas.SoODono;
                    return;
                }

                if (await bau.ContarAsync(campanhaId, cancellationToken) >= RegrasDeTecnosferas.MaximoNoBau)
                {
                    erro = ErrosDeTecnosferas.BauCheio;
                    return;
                }

                var retirada = TecnosferasNaFicha.Retirar(dados!, request.EsferaId!);
                if (retirada is null)
                {
                    erro = ErrosDeTecnosferas.EsferaNaoEncontradaNaFicha;
                    return;
                }

                var nova = EsferaDoBau.Criar(
                    campanhaId,
                    retirada.Value.Tipo,
                    retirada.Value.Nome.Length > EsferaDoBau.NomeTamanhoMaximo ? retirada.Value.Nome[..EsferaDoBau.NomeTamanhoMaximo] : retirada.Value.Nome,
                    retirada.Value.Payload,
                    relogio.GetUtcNow());
                await bau.AdicionarAsync(nova, cancellationToken);
                esferaId = nova.Id;
                erro = await MateriaisService.GravarFichaAsync(fichas, relogio, guardada, dados!, cancellationToken);
                if (erro is not null)
                {
                    return;
                }

                patch = PatchDaFicha(dados!);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventosDaFicha.FichaAtualizadaAsync(guardada!.Ficha, guardada.MestreId, patch, cancellationToken);
        await eventosDoBau.BauAsync(campanhaId, esferaId, AcoesNoBau.Movida, cancellationToken);
        return Vazio.Valor;
    }

    private static JsonElement PatchDaFicha(JsonObject dados) =>
        TecnosferasNaFicha.ComoElemento(new JsonObject
        {
            ["data"] = new JsonObject { ["technospheres"] = TecnosferasNaFicha.Bloco(dados).DeepClone() },
        });

    private static EsferaResponse Resposta(EsferaDoBau e) =>
        new(e.Id, e.Tipo, e.Nome, JsonDocument.Parse(e.Payload).RootElement.Clone(), e.UpdatedAt);
}
