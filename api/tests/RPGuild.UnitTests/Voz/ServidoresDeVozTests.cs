using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Time.Testing;
using RPGuild.Application.Voz;

namespace RPGuild.UnitTests.Voz;

public class ServidoresDeVozTests
{
    private static readonly DateTimeOffset Agora = new(2026, 12, 24, 20, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(null, null)]
    [InlineData("voz.exemplo", "")]
    [InlineData("", "segredo")]
    public void Para_SemTurnConfigurado_SoOsPublicos(string? host, string? segredo)
    {
        var servidores = new ServidoresDeVoz(new TurnOptions(host, segredo), new FakeTimeProvider(Agora)).Para(Guid.NewGuid());

        servidores.ShouldHaveSingleItem().Urls.ShouldAllBe(u => u.StartsWith("stun:"));
    }

    [Fact]
    public void Para_ComTurn_ASenhaETemporariaEConfereComOSegredo()
    {
        var userId = Guid.NewGuid();

        var turn = new ServidoresDeVoz(new TurnOptions("voz.exemplo", "segredo"), new FakeTimeProvider(Agora)).Para(userId)[1];

        turn.Urls.ShouldBe(["turn:voz.exemplo:3478?transport=udp", "turn:voz.exemplo:3478?transport=tcp"]);
        turn.Usuario.ShouldBe($"{(Agora + ServidoresDeVoz.Validade).ToUnixTimeSeconds()}:{userId:N}");
        turn.Senha.ShouldBe(Convert.ToBase64String(HMACSHA1.HashData(Encoding.UTF8.GetBytes("segredo"), Encoding.UTF8.GetBytes(turn.Usuario!))));
    }
}
