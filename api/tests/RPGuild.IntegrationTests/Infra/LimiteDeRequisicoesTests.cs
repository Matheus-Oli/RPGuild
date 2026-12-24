using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace RPGuild.IntegrationTests.Infra;

[Collection(IntegrationCollection.Name)]
public sealed class LimiteDeRequisicoesTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(
        postgres, configuracao: new Dictionary<string, string?> { ["LimiteDeRequisicoes:Habilitado"] = "true" });

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Login_MuitasTentativasDoMesmoIp_Retorna429SemAfetarOutroIp()
    {
        using var cliente = _factory.CriarCliente();
        for (var i = 0; i < 20; i++)
        {
            (await LoginErradoAsync(cliente, "203.0.113.7")).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        }

        var recusada = await LoginErradoAsync(cliente, "203.0.113.7");

        recusada.StatusCode.ShouldBe(HttpStatusCode.TooManyRequests);
        recusada.Content.Headers.ContentType!.MediaType.ShouldBe("application/problem+json");
        recusada.Headers.RetryAfter.ShouldNotBeNull();
        var corpo = await recusada.Content.ReadFromJsonAsync<JsonElement>();
        corpo.GetProperty("code").GetString().ShouldBe("too_many_requests");
        corpo.GetProperty("retryAfterSeconds").GetInt32().ShouldBeInRange(1, 60);
        (await LoginErradoAsync(cliente, "203.0.113.8")).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Login_IPv6_ContaPelaRedeInteira()
    {
        using var cliente = _factory.CriarCliente();
        for (var i = 1; i <= 20; i++)
        {
            await LoginErradoAsync(cliente, $"2001:db8:1:1::{i:x}");
        }

        (await LoginErradoAsync(cliente, "2001:db8:1:1::ffff")).StatusCode.ShouldBe(HttpStatusCode.TooManyRequests);
        (await LoginErradoAsync(cliente, "2001:db8:1:2::1")).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task IpDosWorkersDaCloudflare_NaoJuntaTodoMundoNoMesmoLimite()
    {
        using var cliente = _factory.CriarCliente();
        for (var i = 0; i < 25; i++)
        {
            (await LoginErradoAsync(cliente, "2a06:98c0:3600::103")).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        }
    }

    [Fact]
    public async Task Geral_RajadaDeUmUsuario_RecusaSoEleMesmoComOMesmoIp()
    {
        var abusado = await _factory.CriarUsuarioELogarAsync();
        var vizinho = await _factory.CriarUsuarioELogarAsync();
        using var doAbusado = _factory.CriarClienteAutenticado(abusado.AccessToken);
        using var doVizinho = _factory.CriarClienteAutenticado(vizinho.AccessToken);
        doAbusado.DefaultRequestHeaders.Add("X-Forwarded-For", "203.0.113.9");
        doVizinho.DefaultRequestHeaders.Add("X-Forwarded-For", "203.0.113.9");

        // De 20 em 20: as 1000 de uma vez esgotariam as conexões do Postgres dos testes, e viriam 500 no meio.
        var respostas = new ConcurrentBag<HttpStatusCode>();
        await Parallel.ForEachAsync(Enumerable.Range(0, 1000), new ParallelOptions { MaxDegreeOfParallelism = 20 }, async (_, ct) =>
        {
            using var resposta = await doAbusado.GetAsync("/api/systems", ct);
            respostas.Add(resposta.StatusCode);
        });

        respostas.Count(status => status == HttpStatusCode.OK).ShouldBeGreaterThanOrEqualTo(300);
        respostas.ShouldContain(HttpStatusCode.TooManyRequests);
        (await doVizinho.GetAsync("/api/systems")).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    private static Task<HttpResponseMessage> LoginErradoAsync(HttpClient cliente, string ip)
    {
        var pedido = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login")
        {
            Content = JsonContent.Create(new { email = $"{Guid.NewGuid():N}@rpguild.invalid", password = "errada-123" }),
        };
        pedido.Headers.Add("X-Forwarded-For", ip);
        return cliente.SendAsync(pedido);
    }
}
