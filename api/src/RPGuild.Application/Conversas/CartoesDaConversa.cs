using System.Text.Json;
using System.Text.Json.Nodes;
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
                    guardada.Rolagem.Rolagem.CampaignId,
                    guardada.Rolagem.Rolagem.Descricao ?? guardada.Rolagem.Rolagem.Formula,
                    RolagemEmJson.Escrever(new(respostas.Rolagem(guardada.Rolagem, completa: true), guardada.Dados)))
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
/// A cópia da rolagem guardada na mensagem: a mesma resposta da API, com os mesmos nomes, mais o dado e a bandeja de quem
/// rolou na hora do envio (o chat mostra os dados 3D com eles).
/// </summary>
public sealed record RolagemDoCartaoResponse : RolagemResponse
{
    public RolagemDoCartaoResponse(RolagemResponse rolagem, DadoEBandeja dados) : base(rolagem)
    {
        CorDoDado = dados.CorDoDado;
        CorDaBandeja = dados.CorDaBandeja;
    }

    public string? CorDoDado { get; init; }

    public string? CorDaBandeja { get; init; }
}

internal static class RolagemEmJson
{
    private static readonly string CorDoDado = RegrasDeRolagem.Json.PropertyNamingPolicy!.ConvertName(nameof(RolagemDoCartaoResponse.CorDoDado));
    private static readonly string CorDaBandeja = RegrasDeRolagem.Json.PropertyNamingPolicy!.ConvertName(nameof(RolagemDoCartaoResponse.CorDaBandeja));

    public static string Escrever(RolagemDoCartaoResponse rolagem) => JsonSerializer.Serialize(rolagem, RegrasDeRolagem.Json);

    /// <param name="deHoje">O que o autor usa hoje: vale para a cópia de antes de 24/12/2026, que não tem o dado nem a bandeja.</param>
    public static JsonElement Ler(string json, DadoEBandeja? deHoje)
    {
        var rolagem = JsonNode.Parse(json)!.AsObject();
        if (deHoje is not null && !rolagem.ContainsKey(CorDaBandeja))
        {
            rolagem[CorDoDado] = deHoje.CorDoDado;
            rolagem[CorDaBandeja] = deHoje.CorDaBandeja;
        }

        return JsonSerializer.SerializeToElement(rolagem);
    }
}

/// <param name="Dados">O dado e a bandeja que quem rolou usa agora.</param>
public sealed record RolagemParaMandar(RolagemGuardada Rolagem, DadoEBandeja Dados);

public interface ICartoesRepository
{
    /// <summary>
    /// A rolagem, se é da própria pessoa.
    /// </summary>
    Task<RolagemParaMandar?> RolagemDeAsync(Guid userId, Guid rolagemId, CancellationToken cancellationToken);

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
