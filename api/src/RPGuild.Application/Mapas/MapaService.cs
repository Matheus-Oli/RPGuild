using Microsoft.Extensions.Logging;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Mapas;

namespace RPGuild.Application.Mapas;

/// <summary>
/// O mapa da campanha e os alfinetes dos personagens. Não é tempo real: ninguém recebe evento, e a tela busca de novo
/// ao abrir.
/// </summary>
public sealed class MapaService(
    IMapaRepository mapas,
    AcessoACampanha acessos,
    IStorageService storage,
    ITransacao transacao,
    TimeProvider relogio,
    ILogger<MapaService> logger)
{
    /// <summary>
    /// Todos os membros veem o mapa e todos os alfinetes. Sem mapa criado ainda: desligado, sem imagem e sem alfinetes.
    /// </summary>
    public async Task<Resultado<MapaResponse>> VerAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mapa = await mapas.BuscarAsync(campanhaId, cancellationToken);
        return await RespostaAsync(mapa, userId, acesso.Valor!.OwnerId, cancellationToken);
    }

    /// <summary>
    /// Só o mestre. Trocar a imagem (inclusive por null) apaga todos os alfinetes e a imagem antiga do storage.
    /// O request já chega validado.
    /// </summary>
    public async Task<Resultado<MapaResponse>> MudarAsync(
        Guid userId, Guid campanhaId, MudarMapaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        // Mesma regra da capa e do banner: só vale imagem que o próprio mestre subiu (maps/{userId}/...).
        if (request.ImagemPath is not null && !CaminhoDeMapa.PertenceAo(userId, request.ImagemPath))
        {
            return ErrosDoMapa.ImagemForaDaPasta;
        }

        MapaDaCampanha mapa = null!;
        string? imagemAntiga = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                mapa = await mapas.GarantirParaAlterarAsync(campanhaId, relogio.GetUtcNow(), cancellationToken);
                imagemAntiga = mapa.ImagemPath;
                if (mapa.Mudar(request.Ligado!.Value, request.ImagemPath, relogio.GetUtcNow()))
                {
                    await mapas.RemoverAlfinetesAsync(campanhaId, cancellationToken);
                }

                await mapas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (imagemAntiga is not null && imagemAntiga != mapa.ImagemPath)
        {
            await ApagarImagemAsync(imagemAntiga, cancellationToken);
        }

        return await RespostaAsync(mapa, userId, acesso.Valor!.OwnerId, cancellationToken);
    }

    /// <summary>
    /// Coloca ou move o alfinete da ficha. O jogador só nas fichas dele; o mestre nas dele (NPCs) ou em qualquer uma
    /// que já tenha alfinete. 409 se o mapa está desligado ou sem imagem. O request já chega validado.
    /// </summary>
    public async Task<Resultado<AlfineteResponse>> ColocarAsync(
        Guid userId, Guid campanhaId, Guid fichaId, ColocarAlfineteRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        Erro? erro = null;
        Guid alfineteId = default;
        await transacao.ExecutarAsync(
            async () =>
            {
                var mapa = await mapas.BuscarParaAlterarAsync(campanhaId, cancellationToken);
                var ficha = await mapas.FichaAsync(campanhaId, fichaId, cancellationToken);
                if (ficha is null)
                {
                    erro = ErrosDoMapa.FichaNaoEncontrada;
                    return;
                }

                if (!RegrasDoMapa.PodeColocarOuMover(userId, mestreId, ficha.DonoId, jaColocado: ficha.Alfinete is not null))
                {
                    erro = ErrosDoMapa.SemPermissao;
                    return;
                }

                if (mapa is not { Ligado: true, TemImagem: true })
                {
                    erro = ErrosDoMapa.MapaIndisponivel;
                    return;
                }

                var agora = relogio.GetUtcNow();
                var alfinete = ficha.Alfinete;
                if (alfinete is null)
                {
                    alfinete = AlfineteNoMapa.Criar(campanhaId, fichaId, request.X!.Value, request.Y!.Value, agora);
                    await mapas.AdicionarAlfineteAsync(alfinete, cancellationToken);
                }
                else
                {
                    alfinete.Mover(request.X!.Value, request.Y!.Value, agora);
                }

                await mapas.SalvarAlteracoesAsync(cancellationToken);
                alfineteId = alfinete.Id;
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        return Resposta(await mapas.AlfineteAsync(alfineteId, cancellationToken), userId, mestreId);
    }

    /// <summary>
    /// O dono da ficha ou o mestre.
    /// </summary>
    public async Task<Resultado<Vazio>> RemoverAsync(Guid userId, Guid campanhaId, Guid fichaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var ficha = await mapas.FichaAsync(campanhaId, fichaId, cancellationToken);
        if (ficha is null)
        {
            return ErrosDoMapa.FichaNaoEncontrada;
        }

        if (!RegrasDoMapa.PodeRemover(userId, acesso.Valor!.OwnerId, ficha.DonoId))
        {
            return ErrosDoMapa.SemPermissao;
        }

        if (ficha.Alfinete is null)
        {
            return ErrosDoMapa.AlfineteNaoEncontrado;
        }

        mapas.RemoverAlfinete(ficha.Alfinete);
        await mapas.SalvarAlteracoesAsync(cancellationToken);
        return Vazio.Valor;
    }

    private async Task<MapaResponse> RespostaAsync(
        MapaDaCampanha? mapa, Guid userId, Guid mestreId, CancellationToken cancellationToken)
    {
        if (mapa is null)
        {
            return new MapaResponse(Ligado: false, ImagemUrl: null, Alfinetes: []);
        }

        var alfinetes = await mapas.AlfinetesAsync(mapa.CampaignId, cancellationToken);
        return new MapaResponse(
            mapa.Ligado,
            mapa.ImagemPath is null ? null : storage.ObterUrlPublica(mapa.ImagemPath),
            [.. alfinetes.Select(a => Resposta(a, userId, mestreId))]);
    }

    private AlfineteResponse Resposta(AlfineteGuardado guardado, Guid userId, Guid mestreId)
    {
        var (alfinete, fichaNome, retratoPath, dono) = guardado;
        return new AlfineteResponse(
            alfinete.Id,
            alfinete.CharacterId,
            fichaNome,
            retratoPath is null ? null : storage.ObterUrlPublica(retratoPath),
            new DonoDoAlfineteResponse(dono.Id, dono.Nome, dono.Nick, dono.CorDoDado),
            Npc: dono.Id == mestreId,
            alfinete.X,
            alfinete.Y,
            RegrasDoMapa.PodeMover(userId, mestreId, dono.Id));
    }

    // O mapa já foi salvo: um arquivo órfão no bucket não justifica falhar a requisição.
    private async Task ApagarImagemAsync(string path, CancellationToken cancellationToken)
    {
        try
        {
            await storage.ApagarAsync(path, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao apagar a imagem do mapa {Path} do storage", path);
        }
    }
}
