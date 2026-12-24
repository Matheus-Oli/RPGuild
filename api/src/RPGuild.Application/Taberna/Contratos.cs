using RPGuild.Domain.Taberna;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Taberna;

/// <param name="EmailOuNick">E-mail, nick ou @nick de quem vai receber o pedido.</param>
public sealed record EnviarPedidoRequest(string EmailOuNick);

/// <summary>
/// Outra pessoa nas listas da Taberna. Nunca leva e-mail.
/// </summary>
public sealed record UsuarioDaTaberna(Guid UserId, string Nome, string Nick, string? AvatarUrl);

public sealed record PedidoEnviadoResponse(Guid Id, [property: JsonPropertyName("to")] UsuarioDaTaberna Para, DateTimeOffset CriadoEm);

public sealed record PedidoRecebidoResponse(Guid Id, UsuarioDaTaberna De, DateTimeOffset CriadoEm);

/// <summary>
/// Pedidos pendentes, os mais novos primeiro. Sem paginação.
/// </summary>
public sealed record PedidosResponse(IReadOnlyList<PedidoRecebidoResponse> Recebidos, IReadOnlyList<PedidoEnviadoResponse> Enviados);

/// <param name="AmigosDesde">Quando o pedido foi aceito.</param>
/// <param name="Apelido">Como quem pediu a lista chama o amigo, ou null. O amigo não fica sabendo.</param>
public sealed record AmigoResponse(
    Guid UserId,
    string Nome,
    string Nick,
    string? AvatarUrl,
    int CampanhasEmComum,
    DateTimeOffset AmigosDesde,
    [property: JsonPropertyName("alias")] string? Apelido);

/// <param name="Apelido">Vazio ou null tira.</param>
public sealed record DarApelidoRequest([property: JsonPropertyName("alias")] string? Apelido);

/// <summary>
/// A outra pessoa de uma linha da lista, como está guardada (o avatar ainda é o path no storage).
/// </summary>
public sealed record PessoaDaLista(Guid Id, string Nome, string Nick, string? AvatarPath);

public sealed record AmizadeDaLista(PessoaDaLista Amigo, DateTimeOffset AmigosDesde, string? Apelido);

/// <param name="Enviado">Se fui eu que enviei; senão, é um pedido que recebi.</param>
public sealed record PedidoPendente(Guid Id, bool Enviado, PessoaDaLista Outro, DateTimeOffset CriadoEm);

/// <summary>
/// O status da amizade como fica gravado: pending, accepted ou declined.
/// </summary>
public static class TextoDaAmizade
{
    public static string Texto(this StatusDaAmizade status) => status switch
    {
        StatusDaAmizade.Pendente => "pending",
        StatusDaAmizade.Aceita => "accepted",
        _ => "declined",
    };

    public static StatusDaAmizade Ler(string texto) => texto switch
    {
        "pending" => StatusDaAmizade.Pendente,
        "accepted" => StatusDaAmizade.Aceita,
        "declined" => StatusDaAmizade.Recusada,
        _ => throw new ArgumentException($"Status de amizade desconhecido: \"{texto}\".", nameof(texto)),
    };
}
