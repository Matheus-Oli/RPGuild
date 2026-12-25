using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Homebrew;

namespace RPGuild.Application.Homebrew;

/// <summary>
/// As criações próprias (homebrew) da campanha (Call of Cthulhu, D&amp;D 2024 e Fabula Ultima). Só o mestre cria, edita, libera, apaga e dá; o jogador
/// lê só as liberadas e copia para a própria ficha pelo front. Cada mudança empurra o HomebrewChanged (só para o mestre
/// enquanto a criação está escondida); a ficha que recebe uma criação recebe o CharacterUpdated.
/// </summary>
public sealed class HomebrewService(
    IHomebrewRepository criacoes,
    IFichaRepository fichas,
    AcessoACampanha acessos,
    EventosDoHomebrew eventos,
    EventosDaFicha eventosDaFicha,
    ITransacao transacao,
    TimeProvider relogio)
{
    public async Task<Resultado<List<CriacaoResponse>>> ListarAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var soLiberadas = acesso.Valor!.OwnerId != userId;
        return (await criacoes.ListarAsync(campanhaId, soLiberadas, cancellationToken)).Select(Resposta).ToList();
    }

    public async Task<Resultado<CriacaoResponse>> CriarAsync(
        Guid userId, Guid campanhaId, CriarCriacaoRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (!RegrasDoHomebrew.TiposDoSistema(acesso.Valor!.SystemId)!.Contains(request.Tipo!))
        {
            return ErrosDoHomebrew.TipoDeOutroSistema;
        }

        if (await criacoes.ContarAsync(campanhaId, cancellationToken) >= RegrasDoHomebrew.MaximoNaCampanha)
        {
            return ErrosDoHomebrew.CriacoesDemais;
        }

        var criacao = CriacaoDaCampanha.Criar(
            campanhaId, request.Tipo!, request.Nome!.Trim(), request.Dados!.Value.GetRawText(), relogio.GetUtcNow());
        await criacoes.AdicionarAsync(criacao, cancellationToken);
        await criacoes.SalvarAlteracoesAsync(cancellationToken);
        await eventos.MudouAsync(campanhaId, criacao.Id, "created", soOMestre: true, cancellationToken);
        return Resposta(criacao);
    }

    public async Task<Resultado<CriacaoResponse>> EditarAsync(
        Guid userId, Guid campanhaId, Guid id, EditarCriacaoRequest request, CancellationToken cancellationToken)
    {
        var busca = await DoMestreAsync(userId, campanhaId, id, cancellationToken);
        if (!busca.Sucesso)
        {
            return busca.Erro!;
        }

        var criacao = busca.Valor!;
        criacao.Editar(request.Nome!.Trim(), request.Dados!.Value.GetRawText(), relogio.GetUtcNow());
        await criacoes.SalvarAlteracoesAsync(cancellationToken);
        await eventos.MudouAsync(campanhaId, id, "updated", soOMestre: !criacao.Liberada, cancellationToken);
        return Resposta(criacao);
    }

    /// <summary>
    /// Mostra a criação para os jogadores, ou volta a esconder (as cópias que já estão nas fichas ficam).
    /// </summary>
    public async Task<Resultado<CriacaoResponse>> LiberarAsync(
        Guid userId, Guid campanhaId, Guid id, LiberarCriacaoRequest request, CancellationToken cancellationToken)
    {
        var busca = await DoMestreAsync(userId, campanhaId, id, cancellationToken);
        if (!busca.Sucesso)
        {
            return busca.Erro!;
        }

        var criacao = busca.Valor!;
        criacao.Liberar(request.Liberada!.Value, relogio.GetUtcNow());
        await criacoes.SalvarAlteracoesAsync(cancellationToken);
        await eventos.MudouAsync(campanhaId, id, "updated", soOMestre: false, cancellationToken);
        return Resposta(criacao);
    }

    public async Task<Resultado<Vazio>> ApagarAsync(Guid userId, Guid campanhaId, Guid id, CancellationToken cancellationToken)
    {
        var busca = await DoMestreAsync(userId, campanhaId, id, cancellationToken);
        if (!busca.Sucesso)
        {
            return busca.Erro!;
        }

        criacoes.Remover(busca.Valor!);
        await criacoes.SalvarAlteracoesAsync(cancellationToken);
        await eventos.MudouAsync(campanhaId, id, "deleted", soOMestre: !busca.Valor!.Liberada, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// O mestre põe uma cópia da criação na ficha (escondida ou não), no fim das listas dela.
    /// </summary>
    public async Task<Resultado<Vazio>> DarAsync(
        Guid userId, Guid campanhaId, Guid id, DarCriacaoRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (await criacoes.BuscarAsync(campanhaId, id, cancellationToken) is not { } criacao)
        {
            return ErrosDoHomebrew.NaoEncontrada;
        }

        if (RegrasDoHomebrew.SoNaCriacaoDaFicha(criacao.Tipo))
        {
            return ErrosDoHomebrew.SoNaCriacaoDaFicha;
        }

        var sistema = acesso.Valor!.SystemId;
        var partes = sistema == RegrasDoHomebrew.SistemaCallOfCthulhu ? [ParteDoCallOfCthulhu(criacao)] : request.Partes;
        if (partes is not { Count: > 0 }
            || (sistema != RegrasDoHomebrew.SistemaCallOfCthulhu && !partes.All(p => RegrasDoHomebrew.ListasDoSistema(sistema).Contains(p.Lista!))))
        {
            return ErrosDoHomebrew.PartesInvalidas;
        }

        Erro? erro = null;
        FichaGuardada? guardada = null;
        JsonElement patch = default;
        await transacao.ExecutarAsync(
            async () =>
            {
                guardada = await fichas.BuscarParaAlterarAsync(request.FichaId!.Value, cancellationToken);
                if (guardada is null || guardada.Ficha.CampaignId != campanhaId)
                {
                    erro = ErrosDoHomebrew.FichaNaoEncontrada;
                    return;
                }

                var ficha = guardada.Ficha;
                var dados = JsonNode.Parse(ficha.Dados)!.AsObject();
                var mudou = new JsonObject();
                foreach (var parte in partes)
                {
                    MergePatch.Aplicar(mudou, RegrasDoHomebrew.Acrescentar(dados, parte));
                }

                if (RegrasDeFicha.Tamanho(dados) + RegrasDeFicha.Tamanho(JsonNode.Parse(ficha.Anotacoes)) > RegrasDeFicha.DadosTamanhoMaximo)
                {
                    erro = ErrosDoHomebrew.FichaGrandeDemais;
                    return;
                }

                ficha.Atualizar(ficha.Nome, ficha.RetratoPath, dados.ToJsonString(RegrasDeFicha.Json), ficha.Anotacoes, relogio.GetUtcNow());
                await fichas.SalvarAlteracoesAsync(cancellationToken);
                patch = JsonSerializer.SerializeToElement(new JsonObject { ["data"] = mudou }, RegrasDeFicha.Json);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventosDaFicha.FichaAtualizadaAsync(guardada!.Ficha, guardada.MestreId, patch, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// No Call of Cthulhu, a criação já é um item da lista da ficha: falta só o nome.
    /// </summary>
    private static ParteDaCriacao ParteDoCallOfCthulhu(CriacaoDaCampanha criacao)
    {
        var dados = JsonNode.Parse(criacao.Payload)!.AsObject();
        dados["name"] = criacao.Nome;
        return new(RegrasDoHomebrew.ListaNaFicha(criacao.Tipo), JsonSerializer.SerializeToElement(dados, RegrasDeFicha.Json));
    }

    private async Task<Resultado<CriacaoDaCampanha>> DoMestreAsync(
        Guid userId, Guid campanhaId, Guid id, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return await criacoes.BuscarAsync(campanhaId, id, cancellationToken) is { } criacao ? criacao : ErrosDoHomebrew.NaoEncontrada;
    }

    private static Resultado<Campanha> Conferir(Resultado<Campanha> acesso) =>
        acesso.Sucesso && RegrasDoHomebrew.TiposDoSistema(acesso.Valor!.SystemId) is null ? ErrosDoHomebrew.SistemaSemHomebrew : acesso;

    private static CriacaoResponse Resposta(CriacaoDaCampanha c)
    {
        using var dados = JsonDocument.Parse(c.Payload);
        return new(c.Id, c.Tipo, c.Nome, dados.RootElement.Clone(), c.Liberada, c.UpdatedAt);
    }
}
