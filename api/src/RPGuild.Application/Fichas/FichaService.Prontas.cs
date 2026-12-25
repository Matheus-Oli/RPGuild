using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.Fichas;

namespace RPGuild.Application.Fichas;

/// <summary>
/// Personagens prontos: fichas do mestre que os jogadores escolhem e usam. Não há cópia, a própria ficha troca de dono.
/// </summary>
public sealed partial class FichaService
{
    // O que as linhas de resumo dos sistemas leem. O resto da ficha não vai na lista.
    private static readonly string[] ChavesDoResumo = ["system", "version", "kind", "level", "identity", "traits"];

    /// <summary>
    /// Mestre: todos. Jogador: os disponíveis para ele (também os já escolhidos) e o que está com ele.
    /// </summary>
    public async Task<Resultado<PersonagemProntoResponse[]>> ProntasAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mestreId = acesso.Valor!.OwnerId;
        var ehMestre = userId == mestreId;
        return (await fichas.ListarProntasAsync(campanhaId, cancellationToken))
            .Where(p => ehMestre || p.Ficha.OwnerId == userId || p.Ficha.DisponivelPara(userId))
            .Select(p => new PersonagemProntoResponse(
                p.Ficha.Id,
                p.Ficha.Nome,
                Url(p.Ficha.RetratoPath),
                Resumo(p.Ficha.Dados),
                p.Ficha.Disponivel,
                ehMestre ? p.Ficha.VisivelPara : null,
                p.Ficha.OwnerId == mestreId ? null : new PessoaDaCampanhaResponse(p.Dono.Id, p.Dono.Nome, p.Dono.Nick, Url(p.Dono.AvatarPath)),
                p.Ficha.UpdatedAt))
            .ToArray();
    }

    /// <summary>
    /// Só o mestre, e só com a ficha na mão dele: marca como personagem pronto (ou NPC), liga ou desliga e diz quem vê.
    /// </summary>
    public async Task<Resultado<Vazio>> DisponibilizarAsync(
        Guid userId, Guid fichaId, DisponibilizarFichaRequest request, CancellationToken cancellationToken)
    {
        Erro? erro = null;
        Ficha? ficha = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var guardada = await fichas.BuscarParaAlterarAsync(fichaId, cancellationToken);
                erro = guardada is null || (guardada.MestreId != userId && guardada.Ficha.OwnerId != userId) ? ErrosDeFicha.FichaNaoEncontrada
                    : guardada.MestreId != userId ? ErrosDeFicha.SoOMestreFazPronta
                    : guardada.Ficha.OwnerId != userId ? ErrosDeFicha.ProntaEstaComJogador
                    : null;
                if (erro is not null)
                {
                    return;
                }

                ficha = guardada!.Ficha;
                ficha.Disponibilizar(request.Pronta, request.Disponivel, request.VisivelPara);
                await fichas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.ProntasMudaramAsync(ficha!, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Só o mestre: liga ou desliga vários personagens prontos de uma vez. Os que já estão com um jogador (alguém pode
    /// escolher enquanto o mestre seleciona) ou que não existem mais ficam de fora, sem erro.
    /// </summary>
    public async Task<Resultado<Vazio>> LigarVariasAsync(
        Guid userId, Guid campanhaId, LigarProntasRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMestreAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var mudaram = new List<Ficha>();
        await transacao.ExecutarAsync(
            async () =>
            {
                mudaram.Clear();
                // Sempre na mesma ordem: dois pedidos ao mesmo tempo não se travam um ao outro.
                foreach (var id in request.Fichas.Distinct().Order())
                {
                    var ficha = (await fichas.BuscarParaAlterarAsync(id, cancellationToken))?.Ficha;
                    if (ficha is { Pronta: true } && ficha.CampaignId == campanhaId && ficha.OwnerId == userId
                        && ficha.Disponivel != request.Disponivel)
                    {
                        ficha.Disponibilizar(true, request.Disponivel, ficha.VisivelPara);
                        mudaram.Add(ficha);
                    }
                }

                await fichas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        foreach (var ficha in mudaram)
        {
            await eventos.ProntasMudaramAsync(ficha, cancellationToken);
        }

        return Vazio.Valor;
    }

    /// <summary>
    /// O jogador escolhe um personagem pronto disponível: vale na hora, sem aprovação. Um de cada vez por campanha.
    /// </summary>
    public async Task<Resultado<Vazio>> EscolherAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken)
    {
        if (await fichas.CampanhaDaFichaAsync(fichaId, cancellationToken) is not { } campanhaId)
        {
            return ErrosDeFicha.FichaNaoEncontrada;
        }

        Erro? erro = null;
        Ficha? ficha = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                // A linha do jogador vem antes da ficha, como na remoção dele: dois pedidos dele não passam juntos do
                // limite de um, e ninguém escolhe enquanto está sendo removido. O mestre não tem essa linha.
                if (!await saidas.TravarJogadorAsync(campanhaId, userId, cancellationToken))
                {
                    erro = ErrosDeFicha.FichaNaoEncontrada;
                    return;
                }

                var guardada = await fichas.BuscarParaAlterarAsync(fichaId, cancellationToken);
                erro = guardada is null || (guardada.Ficha.OwnerId != userId && !guardada.Ficha.DisponivelPara(userId)) ? ErrosDeFicha.FichaNaoEncontrada
                    : guardada.Ficha.OwnerId != guardada.MestreId ? ErrosDeFicha.ProntaJaEscolhida
                    : await fichas.TemProntaAsync(campanhaId, userId, cancellationToken) ? ErrosDeFicha.JaTemPronta
                    : null;
                if (erro is not null)
                {
                    return;
                }

                ficha = guardada!.Ficha;
                ficha.Escolher(userId, relogio.GetUtcNow());
                await fichas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.ProntasMudaramAsync(ficha!, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// O jogador devolve o personagem pronto, ou o mestre pega de volta. Fica como está e indisponível.
    /// </summary>
    public async Task<Resultado<Vazio>> DevolverAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken)
    {
        Erro? erro = null;
        Ficha? ficha = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var guardada = await fichas.BuscarParaAlterarAsync(fichaId, cancellationToken);
                erro = guardada is null || (guardada.MestreId != userId && guardada.Ficha.OwnerId != userId) ? ErrosDeFicha.FichaNaoEncontrada
                    : !guardada.Ficha.Pronta || guardada.Ficha.OwnerId == guardada.MestreId ? ErrosDeFicha.NaoEstaComJogador
                    : null;
                if (erro is not null)
                {
                    return;
                }

                ficha = guardada!.Ficha;
                ficha.PassarParaOMestre(guardada.MestreId, relogio.GetUtcNow());
                await fichas.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.ProntasMudaramAsync(ficha!, cancellationToken);
        return Vazio.Valor;
    }

    private static JsonElement Resumo(string dados)
    {
        var tudo = JsonNode.Parse(dados)!.AsObject();
        var resumo = new JsonObject();
        foreach (var chave in ChavesDoResumo)
        {
            if (tudo[chave] is { } valor)
            {
                resumo[chave] = valor.DeepClone();
            }
        }

        if (tudo["creature"] is JsonObject criatura && criatura["type"] is { } tipo)
        {
            resumo["creature"] = new JsonObject { ["type"] = tipo.DeepClone() };
        }

        return Json(resumo.ToJsonString(RegrasDeFicha.Json));
    }
}
