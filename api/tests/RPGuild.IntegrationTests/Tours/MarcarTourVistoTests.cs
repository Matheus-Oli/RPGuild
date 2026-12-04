using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.Time.Testing;
using RPGuild.Infrastructure.Comum;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Tours;

[Collection(IntegrationCollection.Name)]
public sealed class MarcarTourVistoTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Put_TourValido_Retorna204EGravaNoBanco()
    {
        // Arrange
        // Perto do relógio real: o login usa este relógio e o access token não pode nascer vencido.
        var agora = DateTimeOffset.UtcNow.AddMinutes(-1);
        await using var factory = new RPGuildApiFactory(postgres, new FakeTimeProvider(agora));
        var logado = await factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await factory.MarcarVistoAsync(logado, "character", 3);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        var gravado = await factory.TourNoBancoAsync(logado.Id, "character");
        gravado.ShouldNotBeNull();
        gravado.Versao.ShouldBe(3);
        gravado.VistoEm.ShouldBe(RelogioEmMicrossegundos.Truncar(agora));
    }

    [Fact]
    public async Task Put_TourInvalido_Retorna400()
    {
        // Arrange
        var logado = await _factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await _factory.MarcarVistoAsync(logado, "inventario", 1);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Put_VersaoZero_Retorna400()
    {
        // Arrange
        var logado = await _factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await _factory.MarcarVistoAsync(logado, "agenda", 0);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Put_SemToken_Retorna401()
    {
        // Arrange
        using var cliente = _factory.CriarCliente();

        // Act
        var resposta = await cliente.PutAsJsonAsync(ToursDeTeste.Url("character"), new { versao = 1 });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }
}
