using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Npgsql;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Campanhas.Convites;
using RPGuild.IntegrationTests.Infra;
using RPGuild.IntegrationTests.Taberna;

namespace RPGuild.IntegrationTests.LinksDeConvite;

[Collection(IntegrationCollection.Name)]
public sealed class LinksDeConviteTests(PostgresFixture postgres) : IDisposable
{
    private const string DeAmizade = "/api/friends/invite-link";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private static string DaCampanha(Guid campanhaId) => $"{CampanhasDeTeste.Campanha(campanhaId)}/invite-link";

    private static string Link(string codigo) => $"/api/invite-links/{codigo}";

    private static string Aceitar(string codigo) => $"{Link(codigo)}/accept";

    private static async Task<JsonElement> JsonAsync(HttpResponseMessage resposta) =>
        JsonDocument.Parse(await resposta.Content.ReadAsStringAsync()).RootElement;

    private static async Task<string> GerarAsync(RPGuildApiFactory factory, UsuarioLogado dono, string url)
    {
        var resposta = await factory.PostAsync(dono, url);
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        return (await JsonAsync(resposta)).GetProperty("code").GetString()!;
    }

    private async Task PassarSeteDiasAsync(string codigo)
    {
        await using var conexao = new NpgsqlConnection(_factory.ConnectionString);
        await conexao.OpenAsync();
        await using var comando = new NpgsqlCommand(
            "UPDATE invite_links SET created_at = created_at - interval '7 days', expires_at = expires_at - interval '7 days' WHERE code = @codigo",
            conexao);
        comando.Parameters.AddWithValue("codigo", codigo);
        (await comando.ExecuteNonQueryAsync()).ShouldBe(1);
    }

    [Fact]
    public async Task Amizade_QuemAbreEConfirma_ViraAmigoNaHoraEODonoEAvisado()
    {
        var usuarios = await _factory.CriarUsuariosLogadosAsync(2);
        var (dono, visitante) = (usuarios[0], usuarios[1]);
        var codigo = await GerarAsync(_factory, dono, DeAmizade);

        var aberto = await JsonAsync(await _factory.GetAsync(visitante, Link(codigo)));
        aberto.GetProperty("type").GetString().ShouldBe("friend");
        aberto.GetProperty("status").GetString().ShouldBe("open");
        aberto.GetProperty("person").GetProperty("nick").GetString().ShouldBe(dono.Dados.Nick);
        aberto.GetRawText().ShouldNotContain(dono.Dados.Email);

        (await _factory.PostAsync(visitante, Aceitar(codigo))).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await _factory.AmigosDeAsync(dono)).ShouldHaveSingleItem().UserId.ShouldBe(visitante.Id);
        (await JsonAsync(await _factory.GetAsync(visitante, Link(codigo)))).GetProperty("status").GetString().ShouldBe("already_in");
        var aviso = (await _factory.NotificacoesNoBancoAsync(dono.Id)).Where(n => n.Tipo == "friend_request_accepted").ShouldHaveSingleItem();
        JsonDocument.Parse(aviso.Dados).RootElement.GetProperty("viaLink").GetBoolean().ShouldBeTrue();
        (await _factory.PostAsync(visitante, Aceitar(codigo))).DeveSerProblema(HttpStatusCode.Conflict);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Amizade_ComPedidoEntreOsDois_OPedidoViraAmizade(bool doDono)
    {
        var usuarios = await _factory.CriarUsuariosLogadosAsync(2);
        var (dono, visitante) = (usuarios[0], usuarios[1]);
        await (doDono ? _factory.PedirComSucessoAsync(dono, visitante) : _factory.PedirComSucessoAsync(visitante, dono));
        var codigo = await GerarAsync(_factory, dono, DeAmizade);

        (await _factory.PostAsync(visitante, Aceitar(codigo))).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await _factory.AmigosDeAsync(visitante)).ShouldHaveSingleItem().UserId.ShouldBe(dono.Id);
        var pedidos = await _factory.PedidosDeAsync(dono);
        pedidos.Recebidos.ShouldBeEmpty();
        pedidos.Enviados.ShouldBeEmpty();
    }

    [Fact]
    public async Task Amizade_DepoisDeUmaRecusa_OLinkAindaVale()
    {
        var usuarios = await _factory.CriarUsuariosLogadosAsync(2);
        var (dono, visitante) = (usuarios[0], usuarios[1]);
        var pedido = await _factory.PedirComSucessoAsync(dono, visitante);
        (await _factory.PostAsync(visitante, ClienteDaTaberna.Recusar(pedido.Id))).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        var codigo = await GerarAsync(_factory, dono, DeAmizade);

        (await _factory.PostAsync(visitante, Aceitar(codigo))).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await _factory.AmigosDeAsync(dono)).ShouldHaveSingleItem();
    }

    [Fact]
    public async Task Campanha_QuemNaoEAmigoDoMestre_EntraNaHoraEAMesaEAvisada()
    {
        var usuarios = await _factory.CriarUsuariosLogadosAsync(3);
        var (mestre, jogador, visitante) = (usuarios[0], usuarios[1], usuarios[2]);
        var campanha = await _factory.CriarCampanhaAsync(mestre, nome: "A Mina Perdida");
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        var codigo = await GerarAsync(_factory, mestre, DaCampanha(campanha.Id));

        var resposta = await JsonAsync(await _factory.GetAsync(visitante, Link(codigo)));
        resposta.GetProperty("type").GetString().ShouldBe("campaign");
        resposta.GetProperty("status").GetString().ShouldBe("open");
        resposta.GetProperty("campaign").GetProperty("name").GetString().ShouldBe("A Mina Perdida");
        resposta.GetProperty("playerCount").GetInt32().ShouldBe(1);
        resposta.GetRawText().ShouldNotContain(jogador.Dados.Nick, customMessage: "os nomes da mesa só depois de entrar");

        (await _factory.PostAsync(visitante, Aceitar(codigo))).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await _factory.CampanhasDeAsync(visitante)).Select(c => (c.Id, c.Papel)).ShouldBe([(campanha.Id, "player")]);
        foreach (var avisado in new[] { mestre, jogador })
        {
            (await _factory.NotificacoesNoBancoAsync(avisado.Id)).Where(n => n.Tipo == "player_joined").ShouldHaveSingleItem();
        }

        (await _factory.AmigosDeAsync(visitante)).ShouldBeEmpty("entrar na mesa não cria amizade");
        (await _factory.PostAsync(visitante, Aceitar(codigo))).DeveSerProblema(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Campanha_ComConvitePendente_OConviteContaComoAceito()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(1);
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var convite = (await _factory.ConvidarComSucessoAsync(mestre, campanha.Id, amigos[0])).ShouldHaveSingleItem();
        var codigo = await GerarAsync(_factory, mestre, DaCampanha(campanha.Id));

        (await _factory.PostAsync(amigos[0], Aceitar(codigo))).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        (await _factory.StatusNoBancoAsync(convite.Id)).ShouldBe("accepted");
    }

    [Fact]
    public async Task Campanha_SoOMestreVeGeraEDesativa()
    {
        var usuarios = await _factory.CriarUsuariosLogadosAsync(3);
        var (mestre, jogador, estranho) = (usuarios[0], usuarios[1], usuarios[2]);
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        var codigo = await GerarAsync(_factory, mestre, DaCampanha(campanha.Id));
        var url = DaCampanha(campanha.Id);

        foreach (var (quem, status) in new[] { (jogador, HttpStatusCode.Forbidden), (estranho, HttpStatusCode.NotFound) })
        {
            (await _factory.GetAsync(quem, url)).DeveSerProblema(status);
            (await _factory.PostAsync(quem, url)).DeveSerProblema(status);
            (await _factory.DeleteAsync(quem, url)).DeveSerProblema(status);

            // O campaignId na query não troca o alvo do link de amizade.
            (await JsonAsync(await _factory.GetAsync(quem, $"{DeAmizade}?campaignId={campanha.Id}")))
                .GetProperty("link").ValueKind.ShouldBe(JsonValueKind.Null);
        }

        (await _factory.GetAsync(estranho, Link(codigo))).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task ProprioLink_NaoServeParaQuemCriou()
    {
        var mestre = (await _factory.CriarUsuariosLogadosAsync(1))[0];
        var campanha = await _factory.CriarCampanhaAsync(mestre);

        foreach (var url in new[] { DeAmizade, DaCampanha(campanha.Id) })
        {
            var codigo = await GerarAsync(_factory, mestre, url);
            (await JsonAsync(await _factory.GetAsync(mestre, Link(codigo)))).GetProperty("status").GetString().ShouldBe("own");
            (await _factory.PostAsync(mestre, Aceitar(codigo))).DeveSerProblema(HttpStatusCode.Conflict);
        }
    }

    [Fact]
    public async Task TrocarEDesativar_OLinkAntigoParaDeFuncionar()
    {
        var usuarios = await _factory.CriarUsuariosLogadosAsync(2);
        var (dono, visitante) = (usuarios[0], usuarios[1]);
        var antigo = await GerarAsync(_factory, dono, DeAmizade);

        var novo = await GerarAsync(_factory, dono, DeAmizade);
        novo.ShouldNotBe(antigo);
        (await _factory.PostAsync(visitante, Aceitar(antigo))).DeveSerProblema(HttpStatusCode.NotFound);
        (await JsonAsync(await _factory.GetAsync(dono, DeAmizade))).GetProperty("link").GetProperty("code").GetString().ShouldBe(novo);

        (await _factory.DeleteAsync(dono, DeAmizade)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await _factory.GetAsync(visitante, Link(novo))).DeveSerProblema(HttpStatusCode.NotFound);
        (await JsonAsync(await _factory.GetAsync(dono, DeAmizade))).GetProperty("link").ValueKind.ShouldBe(JsonValueKind.Null);
    }

    [Fact]
    public async Task GerarDuasVezesAoMesmoTempo_FicaUmLinkSo()
    {
        var dono = (await _factory.CriarUsuariosLogadosAsync(1))[0];

        var respostas = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => _factory.PostAsync(dono, DeAmizade)));

        respostas.ShouldAllBe(r => r.StatusCode == HttpStatusCode.Created);
        (await JsonAsync(await _factory.GetAsync(dono, DeAmizade))).GetProperty("link").ValueKind.ShouldBe(JsonValueKind.Object);
    }

    [Fact]
    public async Task DepoisDe7Dias_OLinkNaoValeMais()
    {
        var usuarios = await _factory.CriarUsuariosLogadosAsync(2);
        var (dono, visitante) = (usuarios[0], usuarios[1]);
        var resposta = await JsonAsync(await _factory.PostAsync(dono, DeAmizade));
        var codigo = resposta.GetProperty("code").GetString()!;
        (resposta.GetProperty("expiresAt").GetDateTimeOffset() - resposta.GetProperty("createdAt").GetDateTimeOffset())
            .ShouldBe(TimeSpan.FromDays(7));

        await PassarSeteDiasAsync(codigo);

        (await _factory.GetAsync(visitante, Link(codigo))).DeveSerProblema(HttpStatusCode.NotFound);
        (await _factory.PostAsync(visitante, Aceitar(codigo))).DeveSerProblema(HttpStatusCode.NotFound);
        (await JsonAsync(await _factory.GetAsync(dono, DeAmizade))).GetProperty("link").ValueKind.ShouldBe(JsonValueKind.Null);
        (await GerarAsync(_factory, dono, DeAmizade)).ShouldNotBe(codigo);
    }

    [Fact]
    public async Task Previa_SemConta_MostraSoQuemConvidaEACampanha()
    {
        var mestre = (await _factory.CriarUsuariosLogadosAsync(1))[0];
        var campanha = await _factory.CriarCampanhaAsync(mestre, nome: "A Mina Perdida");
        var daCampanha = await GerarAsync(_factory, mestre, DaCampanha(campanha.Id));
        var deAmizade = await GerarAsync(_factory, mestre, DeAmizade);
        using var anonimo = _factory.CriarCliente();

        var previa = await JsonAsync(await anonimo.GetAsync($"{Link(daCampanha)}/preview"));
        previa.EnumerateObject().Select(p => p.Name).ShouldBe(["type", "name", "campaignName", "imageUrl"]);
        previa.GetProperty("type").GetString().ShouldBe("campaign");
        previa.GetProperty("name").GetString().ShouldBe(mestre.Dados.Nome);
        previa.GetProperty("campaignName").GetString().ShouldBe("A Mina Perdida");

        var amizade = await JsonAsync(await anonimo.GetAsync($"{Link(deAmizade)}/preview"));
        amizade.GetProperty("type").GetString().ShouldBe("friend");
        amizade.GetProperty("campaignName").ValueKind.ShouldBe(JsonValueKind.Null);

        (await _factory.DeleteAsync(mestre, DeAmizade)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await anonimo.GetAsync($"{Link(deAmizade)}/preview")).DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task SemConta_Retorna401()
    {
        var dono = (await _factory.CriarUsuariosLogadosAsync(1))[0];
        var codigo = await GerarAsync(_factory, dono, DeAmizade);
        using var anonimo = _factory.CriarCliente();

        (await anonimo.GetAsync(Link(codigo))).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        (await anonimo.PostAsync(Aceitar(codigo), content: null)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }
}
