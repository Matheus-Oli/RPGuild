using System.Text.Json;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Rolagens;
using RPGuild.Domain.Conversas;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Conversas;

/// <summary>
/// O que dá para mandar como cartão numa conversa. A rolagem é só a da própria pessoa. A ficha e o documento, só quando
/// todos da conversa estão na mesma campanha: a ficha própria (o mestre manda qualquer uma dela) e o documento próprio ou
/// público. Mandar não dá acesso a ninguém: para abrir valem as permissões de sempre.
/// </summary>
public sealed class CartoesDaConversa(
    ICartoesRepository cartoes, IRolagemRepository rolagens, RespostasDasRolagens respostas, AcessoAConversa acesso, TimeProvider relogio)
{
    /// <summary>Quantas rolagens aparecem para escolher.</summary>
    public const int MaximoDeRolagens = 20;

    public async Task<Resultado<ParaMandarResponse>> ParaMandarAsync(Guid userId, Guid conversaId, CancellationToken cancellationToken)
    {
        var aberta = await acesso.AbrirAsync(userId, conversaId, cancellationToken);
        if (aberta.Valor is not { } conversa)
        {
            return aberta.Erro!;
        }

        // No chat da campanha, só as dela.
        var filtro = new FiltroDeRolagens(
            relogio.GetUtcNow() - RegrasDeRolagem.Retencao, CampanhaId: conversa.Conversa.CampanhaId, AutorId: userId);
        var minhas = await rolagens.ListarAsync(filtro, apos: null, MaximoDeRolagens, cancellationToken);
        return new ParaMandarResponse(
            [.. minhas.Select(r => respostas.Rolagem(r, completa: true))],
            await cartoes.DasCampanhasAsync(userId, conversa.Ids, cancellationToken));
    }

    public async Task<Resultado<CartaoDaMensagem>> MontarAsync(
        Guid userId, ConversaAberta conversa, CartaoRequest request, CancellationToken cancellationToken)
    {
        if (request.Tipo == TipoDoCartao.Rolagem)
        {
            return await cartoes.RolagemDeAsync(userId, request.Id, cancellationToken) is { } guardada
                ? new CartaoDaMensagem(
                    TipoDoCartao.Rolagem,
                    request.Id,
                    guardada.Rolagem.CampaignId,
                    guardada.Rolagem.Descricao ?? guardada.Rolagem.Formula,
                    RolagemEmJson.Escrever(respostas.Rolagem(guardada, completa: true)))
                : ErrosDeConversas.CartaoIndisponivel;
        }

        foreach (var campanha in await cartoes.DasCampanhasAsync(userId, conversa.Ids, cancellationToken))
        {
            var itens = request.Tipo == TipoDoCartao.Ficha ? campanha.Fichas : campanha.Documentos;
            if (itens.FirstOrDefault(i => i.Id == request.Id) is { } item)
            {
                return new CartaoDaMensagem(request.Tipo, item.Id, campanha.Id, item.Nome);
            }
        }

        return ErrosDeConversas.CartaoIndisponivel;
    }
}

/// <summary>
/// A cópia da rolagem guardada na mensagem: a mesma resposta da API, com os mesmos nomes.
/// </summary>
internal static class RolagemEmJson
{
    public static string Escrever(RolagemResponse rolagem) => JsonSerializer.Serialize(rolagem, RegrasDeRolagem.Json);

    public static JsonElement Ler(string json)
    {
        using var documento = JsonDocument.Parse(json);
        return documento.RootElement.Clone();
    }
}

public interface ICartoesRepository
{
    /// <summary>
    /// A rolagem, se é da própria pessoa.
    /// </summary>
    Task<RolagemGuardada?> RolagemDeAsync(Guid userId, Guid rolagemId, CancellationToken cancellationToken);

    /// <summary>
    /// As campanhas em que todos os <paramref name="participantes"/> estão, com as fichas e os documentos que
    /// <paramref name="userId"/> pode mandar. Sem as campanhas em que não há nenhum.
    /// </summary>
    Task<IReadOnlyList<CampanhaParaMandarResponse>> DasCampanhasAsync(
        Guid userId, IReadOnlyCollection<Guid> participantes, CancellationToken cancellationToken);

    /// <summary>
    /// Quem abre cada ficha e documento dos cartões, pelo id deles. O que foi excluído não vem.
    /// </summary>
    Task<IReadOnlyDictionary<Guid, AcessoDoCartao>> AcessosAsync(
        IReadOnlyCollection<CartaoDaMensagem> cartoes, CancellationToken cancellationToken);
}

/// <param name="Escolhidos">Quem o dono do documento privado escolheu.</param>
/// <param name="Mesa">O mestre e os jogadores da campanha.</param>
public sealed record AcessoDoCartao(
    Guid DonoId, Guid MestreId, bool Publico, IReadOnlyCollection<Guid> Escolhidos, IReadOnlySet<Guid> Mesa)
{
    public bool PodeAbrir(Guid userId) =>
        Mesa.Contains(userId) && (Publico || userId == DonoId || userId == MestreId || Escolhidos.Contains(userId));
}
