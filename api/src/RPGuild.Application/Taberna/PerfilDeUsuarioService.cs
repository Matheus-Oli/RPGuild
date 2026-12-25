using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Oficina;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Contas;
using RPGuild.Domain.Taberna;

namespace RPGuild.Application.Taberna;

/// <summary>
/// Perfil de outro usuário, aberto pela campanha ou pela Taberna. Qualquer usuário logado vê nome, nick, avatar, a
/// data de entrada, a apresentação, o dado e a bandeja; as campanhas em comum e a amizade são as de quem está vendo.
/// </summary>
public sealed class PerfilDeUsuarioService(
    IIdentityService identity,
    IAmizadeRepository amizades,
    ICampanhasEmComum campanhasEmComum,
    IStorageService storage,
    IOficinaRepository oficina)
{
    public async Task<Resultado<PerfilDeUsuarioResponse>> ObterAsync(Guid userId, string nick, CancellationToken cancellationToken)
    {
        // Nick fora da regra não existe: 404, como o nick que ninguém usa.
        var dono = Nick.EhValido(nick) ? await identity.BuscarPorNickAsync(Nick.Normalizar(nick), cancellationToken) : null;
        if (dono is null)
        {
            return ErrosDaTaberna.PerfilNaoEncontrado;
        }

        var mesmaPessoa = dono.Id == userId;
        var emComum = mesmaPessoa ? [] : await campanhasEmComum.ListarAsync(userId, dono.Id, cancellationToken);
        var amizade = mesmaPessoa
            ? new AmizadeComUsuarioResponse(SituacaoDaAmizade.Eu, null, null)
            : Situacao(await amizades.BuscarDoParAsync(userId, dono.Id, cancellationToken), userId);

        var apresentacao = dono.Apresentacao ?? ApresentacaoDoPerfil.Vazia;
        return new PerfilDeUsuarioResponse(
            dono.Id,
            dono.Nome,
            dono.Nick,
            dono.AvatarPath is null ? null : storage.ObterUrlPublica(dono.AvatarPath),
            dono.CriadoEm,
            apresentacao.Bio,
            apresentacao.CostumaJogarComo,
            apresentacao.SistemasFavoritos,
            dono.CorDoDado,
            dono.CorDaBandeja,
            emComum,
            amizade,
            await oficina.ContarDoAutorAsync(dono.Id, soPublicas: true, cancellationToken));
    }

    private static AmizadeComUsuarioResponse Situacao(Amizade? linha, Guid userId) => linha?.Status switch
    {
        StatusDaAmizade.Aceita => new(SituacaoDaAmizade.Amigos, null, linha.RespondedAt, linha.ApelidoDadoPor(userId)),
        StatusDaAmizade.Pendente when linha.RequesterId == userId => new(SituacaoDaAmizade.PedidoEnviado, linha.Id, null),
        StatusDaAmizade.Pendente => new(SituacaoDaAmizade.PedidoRecebido, linha.Id, null),
        _ => new(SituacaoDaAmizade.Nenhuma, null, null),
    };
}
