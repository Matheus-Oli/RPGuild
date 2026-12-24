using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace RPGuild.Application.Voz;

/// <summary>
/// O servidor TURN (coturn, no Compose da VM), por onde a voz passa quando a rede de alguém não deixa a conexão direta.
/// </summary>
/// <param name="Host">O domínio dele. Vazio: sem TURN, só a conexão direta.</param>
/// <param name="Segredo">O mesmo do coturn (static-auth-secret).</param>
public sealed record TurnOptions(string? Host, string? Segredo);

/// <summary>
/// A lista de servidores que cada navegador recebe ao entrar. A senha do TURN é temporária e sai do segredo
/// (o "TURN REST API", que o coturn confere sozinho), então o segredo nunca vai para o navegador.
/// </summary>
public sealed class ServidoresDeVoz(TurnOptions turn, TimeProvider relogio)
{
    public static readonly TimeSpan Validade = TimeSpan.FromHours(12);

    private static readonly ServidorDeVoz Publicos = new(["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"]);

    public IReadOnlyList<ServidorDeVoz> Para(Guid userId)
    {
        if (string.IsNullOrWhiteSpace(turn.Host) || string.IsNullOrWhiteSpace(turn.Segredo))
        {
            return [Publicos];
        }

        var vence = (relogio.GetUtcNow() + Validade).ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture);
        var usuario = $"{vence}:{userId:N}";

        // O protocolo pede HMAC-SHA1.
#pragma warning disable CA5350
        var senha = Convert.ToBase64String(HMACSHA1.HashData(Encoding.UTF8.GetBytes(turn.Segredo), Encoding.UTF8.GetBytes(usuario)));
#pragma warning restore CA5350
        return
        [
            Publicos,
            new([$"turn:{turn.Host}:3478?transport=udp", $"turn:{turn.Host}:3478?transport=tcp"], usuario, senha),
        ];
    }
}
