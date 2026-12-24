using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Voz;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Voz;

[Collection(IntegrationCollection.Name)]
public sealed class ChamadaDeVozTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private static string Url(Guid campanhaId) => $"/api/campaigns/{campanhaId}/call";

    private async Task<(UsuarioLogado Mestre, UsuarioLogado Jogador, Guid CampanhaId)> MesaAsync()
    {
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        return (mestre, jogador, campanha.Id);
    }

    private static string?[] Peers(JsonElement chamada) =>
        [.. chamada.GetProperty("participants").EnumerateArray().Select(p => p.GetProperty("peerId").GetString())];

    // O que a fila faz depois da espera.
    private async Task AvisarAsync(Guid campanhaId, Guid quemAbriu)
    {
        await using var escopo = _factory.Services.CreateAsyncScope();
        await escopo.ServiceProvider.GetRequiredService<AvisosDaChamada>().AvisarAsync(campanhaId, quemAbriu, CancellationToken.None);
    }

    private async Task<List<JsonElement>> SininhoAsync(UsuarioLogado quem)
    {
        var resposta = await _factory.GetAsync(quem, "/api/notifications?unread=true");
        var pagina = await resposta.Content.ReadFromJsonAsync<JsonElement>();
        return [.. pagina.GetProperty("items").EnumerateArray().Where(n => n.GetProperty("type").GetString() == "call_started")];
    }

    [Fact]
    public async Task Entrar_OsDoisSeVeemETrocamRecados()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        await using var doMestre = await ConexaoNoHub.AbrirAsync(_factory, mestre.AccessToken);
        await using var doJogador = await ConexaoNoHub.AbrirAsync(_factory, jogador.AccessToken);

        // Act
        var primeira = await doMestre.EntrarNaChamadaAsync(campanhaId, "m");
        await doJogador.EsperarAsync("CallChanged", c => Peers(c).SequenceEqual(["m"]));
        var segunda = await doJogador.EntrarNaChamadaAsync(campanhaId, "j", mudo: true);
        await doJogador.SinalizarAsync("m", "oferta");

        // Assert
        primeira.GetProperty("error").ValueKind.ShouldBe(JsonValueKind.Null);
        primeira.GetProperty("iceServers").GetArrayLength().ShouldBeGreaterThan(0);
        Peers(segunda).ShouldBe(["m", "j"]);
        var chamada = await doMestre.EsperarAsync("CallChanged", c => Peers(c).Length == 2);
        chamada.GetProperty("campaignId").GetGuid().ShouldBe(campanhaId);
        chamada.GetProperty("participants")[1].GetProperty("userId").GetGuid().ShouldBe(jogador.Id);
        chamada.GetProperty("participants")[1].GetProperty("muted").GetBoolean().ShouldBeTrue();
        var sinal = await doMestre.EsperarAsync("CallSignal");
        sinal.GetProperty("from").GetString().ShouldBe("j");
        sinal.GetProperty("data").GetString().ShouldBe("oferta");

        // Act e Assert: mudo e saída
        await doJogador.MudarMudoAsync(false);
        await doMestre.EsperarAsync("CallChanged", c => Peers(c).Length == 2 && !c.GetProperty("participants")[1].GetProperty("muted").GetBoolean());
        await doJogador.MudarMudoAsync(true, semSom: true);
        await doMestre.EsperarAsync("CallChanged", c => Peers(c).Length == 2 && c.GetProperty("participants")[1].GetProperty("deafened").GetBoolean());
        doMestre.Esquecer();
        await doJogador.SairDaChamadaAsync();
        await doMestre.EsperarAsync("CallChanged", c => Peers(c).SequenceEqual(["m"]));
        var lida = await (await _factory.GetAsync(jogador, Url(campanhaId))).Content.ReadFromJsonAsync<JsonElement>();
        Peers(lida).ShouldBe(["m"]);
    }

    [Fact]
    public async Task QuemNaoEDaCampanha_NaoEntraNaoVeENaoMandaRecado()
    {
        // Arrange
        var (mestre, _, campanhaId) = await MesaAsync();
        var (deFora, _) = await _factory.CriarDoisUsuariosLogadosAsync();
        await using var doMestre = await ConexaoNoHub.AbrirAsync(_factory, mestre.AccessToken);
        await using var hubDeFora = await ConexaoNoHub.AbrirAsync(_factory, deFora.AccessToken);
        await doMestre.EntrarNaChamadaAsync(campanhaId, "m");

        // Act
        var entrada = await hubDeFora.EntrarNaChamadaAsync(campanhaId, "x");
        await hubDeFora.SinalizarAsync("m", "oferta");

        // Assert
        entrada.GetProperty("error").GetString().ShouldBe("not_found");
        entrada.GetProperty("participants").GetArrayLength().ShouldBe(0);
        entrada.GetProperty("iceServers").GetArrayLength().ShouldBe(0);
        (await _factory.GetAsync(deFora, Url(campanhaId))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        await doMestre.NaoRecebeAsync("CallSignal");
        hubDeFora.Recebidos.ShouldNotContain(e => e.Evento == "CallChanged");
    }

    [Fact]
    public async Task OutraAba_TiraAPrimeira_EACampanhaExcluidaEncerra()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        await using var aba1 = await ConexaoNoHub.AbrirAsync(_factory, jogador.AccessToken);
        await using var aba2 = await ConexaoNoHub.AbrirAsync(_factory, jogador.AccessToken);
        await aba1.EntrarNaChamadaAsync(campanhaId, "j1");

        // Act e Assert
        await aba2.EntrarNaChamadaAsync(campanhaId, "j2");
        (await aba1.EsperarAsync("CallEnded")).GetProperty("reason").GetString().ShouldBe("moved");
        aba2.Recebidos.ShouldNotContain(e => e.Evento == "CallEnded");

        var nome = (await (await _factory.GetAsync(mestre, CampanhasDeTeste.Campanha(campanhaId))).Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("name").GetString()!;
        (await _factory.ExcluirAsync(mestre, campanhaId, nome, ConfirmacaoDeExclusao.Frase)).IsSuccessStatusCode.ShouldBeTrue();
        (await aba2.EsperarAsync("CallEnded")).GetProperty("reason").GetString().ShouldBe("closed");
    }

    [Fact]
    public async Task JogadorRemovido_SaiDaChamada()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        await using var doJogador = await ConexaoNoHub.AbrirAsync(_factory, jogador.AccessToken);
        await doJogador.EntrarNaChamadaAsync(campanhaId, "j");

        // Act
        using (var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken))
        {
            var remocao = await cliente.PostAsJsonAsync(
                $"{CampanhasDeTeste.Campanha(campanhaId)}/members/{jogador.Id}/removal", new { fichas = Array.Empty<object>(), docs = "delete" });
            remocao.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        }

        // Assert
        (await doJogador.EsperarAsync("CallEnded")).GetProperty("reason").GetString().ShouldBe("removed");
        var lida = await (await _factory.GetAsync(mestre, Url(campanhaId))).Content.ReadFromJsonAsync<JsonElement>();
        Peers(lida).ShouldBeEmpty();
    }

    [Fact]
    public async Task Abrir_AvisaSoQuemEstaFora_EOAvisoSomeQuandoAcaba()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        await using var doMestre = await ConexaoNoHub.AbrirAsync(_factory, mestre.AccessToken);
        await doMestre.EntrarNaChamadaAsync(campanhaId, "m");

        // Act
        await AvisarAsync(campanhaId, mestre.Id);
        await AvisarAsync(campanhaId, mestre.Id);

        // Assert
        var dados = (await SininhoAsync(jogador)).ShouldHaveSingleItem().GetProperty("data");
        dados.GetProperty("campaignId").GetGuid().ShouldBe(campanhaId);
        dados.GetProperty("campaignName").GetString().ShouldNotBeNullOrEmpty();
        dados.GetProperty("name").GetString().ShouldNotBeNullOrEmpty();
        (await SininhoAsync(mestre)).ShouldBeEmpty();

        await doMestre.SairDaChamadaAsync();
        (await SininhoAsync(jogador)).ShouldBeEmpty();
    }
}
