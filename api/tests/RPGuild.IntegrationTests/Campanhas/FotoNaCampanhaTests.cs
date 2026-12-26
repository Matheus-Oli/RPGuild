using System.Net;
using System.Text.Json;
using RPGuild.IntegrationTests.Campanhas.Convites;
using RPGuild.IntegrationTests.Campanhas.TempoReal;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Campanhas;

[Collection(IntegrationCollection.Name)]
public sealed class FotoNaCampanhaTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private static string Url(Guid campanhaId) => $"/api/campaigns/{campanhaId}/members/me/avatar";

    private async Task<HttpResponseMessage> TrocarAsync(UsuarioLogado quem, Guid campanhaId, string? path)
    {
        using var cliente = _factory.CriarClienteAutenticado(quem.AccessToken);
        return await cliente.PutAsJsonAsync(Url(campanhaId), new { avatarPath = path });
    }

    private async Task<string> TrocarAFotoDoPerfilAsync(UsuarioLogado quem)
    {
        var avatar = quem.NovoAvatar();
        using var cliente = _factory.CriarClienteAutenticado(quem.AccessToken);
        (await cliente.PutAsJsonAsync("/api/me", new { nome = quem.Dados.Nome, nick = quem.Dados.Nick, avatarPath = avatar }))
            .StatusCode.ShouldBe(HttpStatusCode.OK);
        return _factory.Storage.ObterUrlPublica(avatar);
    }

    private async Task<(UsuarioLogado Mestre, UsuarioLogado Jogador, Guid CampanhaId)> MesaAsync()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(1);
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var convite = (await _factory.ConvidarComSucessoAsync(mestre, campanha.Id, amigos[0])).ShouldHaveSingleItem();
        (await _factory.AceitarAsync(amigos[0], convite.Id)).IsSuccessStatusCode.ShouldBeTrue();
        return (mestre, amigos[0], campanha.Id);
    }

    private async Task<JsonElement> LerAsync(UsuarioLogado quem, string url)
    {
        var resposta = await _factory.GetAsync(quem, url);
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK, $"{url}: {await resposta.Content.ReadAsStringAsync()}");
        return await resposta.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<JsonElement> CriarAsync(UsuarioLogado quem, string url, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(quem.AccessToken);
        var resposta = await cliente.PostAsJsonAsync(url, corpo);
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created, $"{url}: {await resposta.Content.ReadAsStringAsync()}");
        return await resposta.Content.ReadFromJsonAsync<JsonElement>();
    }

    // Todo avatarUrl da pessoa que aparece na resposta, em qualquer nível.
    private static IEnumerable<string?> FotosDe(JsonElement json, Guid userId)
    {
        if (json.ValueKind == JsonValueKind.Array)
        {
            return json.EnumerateArray().SelectMany(item => FotosDe(item, userId));
        }

        if (json.ValueKind != JsonValueKind.Object)
        {
            return [];
        }

        var dentro = json.EnumerateObject().SelectMany(p => FotosDe(p.Value, userId));
        return json.TryGetProperty("avatarUrl", out var foto)
            && json.TryGetProperty("userId", out var id)
            && id.ValueKind == JsonValueKind.String
            && id.GetGuid() == userId
                ? dentro.Append(foto.GetString())
                : dentro;
    }

    [Fact]
    public async Task Trocar_ApareceEmTudoDaCampanha_ESoNela()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var outra = await _factory.CriarCampanhaAsync(mestre, "Outra");
        await _factory.AdicionarJogadorAsync(outra.Id, jogador);
        var doPerfil = await TrocarAFotoDoPerfilAsync(jogador);
        var campanha = $"/api/campaigns/{campanhaId}";
        var path = jogador.NovoAvatar();
        var daCampanha = _factory.Storage.ObterUrlPublica(path);

        // Act
        (await TrocarAsync(jogador, campanhaId, path)).StatusCode.ShouldBe(HttpStatusCode.OK);

        // Assert: o que nasce depois já vem com ela.
        var chat = (await LerAsync(jogador, $"/api/conversations/campaigns/{campanhaId}")).GetProperty("id").GetGuid();
        var mensagem = await CriarAsync(jogador, $"/api/conversations/{chat}/messages", new { text = "oi" });
        FotosDe(mensagem, jogador.Id).ShouldBe([daCampanha]);
        using (var cliente = _factory.CriarClienteAutenticado(jogador.AccessToken))
        {
            (await cliente.PutAsJsonAsync(
                $"/api/conversations/{chat}/messages/{mensagem.GetProperty("id").GetGuid()}/reaction", new { emoji = "👍" }))
                .IsSuccessStatusCode.ShouldBeTrue();
        }

        FotosDe(await CriarAsync(jogador, $"{campanha}/rolls", new { source = "tray", formula = "1d6" }), jogador.Id).ShouldBe([daCampanha]);
        var ficha = await CriarAsync(
            jogador, $"{campanha}/characters", new { name = "Ficha", data = new { }, notes = new { } });
        var documento = await CriarAsync(jogador, $"{campanha}/documents", new { title = "Diário" });
        var sessao = await CriarAsync(
            mestre,
            $"{campanha}/sessions",
            new { title = "Sessão", start = DateTimeOffset.UtcNow.AddDays(2).ToString("O"), durationMin = 60, invitees = new[] { jogador.Id } });

        // E o que já existia também.
        string[] urls =
        [
            campanha,
            $"{campanha}/members",
            $"{campanha}/rolls",
            $"{campanha}/rolls/feed",
            $"{campanha}/documents/tree",
            $"{campanha}/sessions",
            $"/api/sessions/{sessao.GetProperty("id").GetGuid()}",
            $"/api/characters/{ficha.GetProperty("id").GetGuid()}",
            $"/api/documents/{documento.GetProperty("id").GetGuid()}",
            $"/api/conversations/{chat}",
            $"/api/conversations/{chat}/messages",
            "/api/conversations",
        ];
        foreach (var url in urls)
        {
            var fotos = FotosDe(await LerAsync(mestre, url), jogador.Id).ToList();
            fotos.ShouldNotBeEmpty(url);
            fotos.ShouldAllBe(f => f == daCampanha, url);
        }

        // Fora dela, a do perfil.
        var direta = await LerAsync(mestre, $"/api/campaigns/{outra.Id}/members");
        FotosDe(direta, jogador.Id).ShouldBe([doPerfil]);
        FotosDe(await LerAsync(mestre, $"/api/users/{jogador.Dados.Nick}"), jogador.Id).ShouldBe([doPerfil]);
        FotosDe(await LerAsync(mestre, "/api/campaigns"), jogador.Id).ShouldBe([doPerfil, daCampanha], ignoreOrder: true);
    }

    [Fact]
    public async Task Trocar_NaConversaDeDois_ContinuaADoPerfil()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var doPerfil = await TrocarAFotoDoPerfilAsync(jogador);
        (await TrocarAsync(jogador, campanhaId, jogador.NovoAvatar())).StatusCode.ShouldBe(HttpStatusCode.OK);

        // Act
        using var cliente = _factory.CriarClienteAutenticado(jogador.AccessToken);
        var conversa = await (await cliente.PostAsJsonAsync("/api/conversations/direct", new { userId = mestre.Id }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var id = conversa.GetProperty("id").GetGuid();
        var mensagem = await CriarAsync(jogador, $"/api/conversations/{id}/messages", new { text = "oi" });

        // Assert
        FotosDe(mensagem, jogador.Id).ShouldBe([doPerfil]);
        FotosDe(await LerAsync(mestre, "/api/conversations"), jogador.Id).ShouldAllBe(f => f == doPerfil);
    }

    [Fact]
    public async Task Trocar_OMestre_AvisaAMesaEAChamada()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        await using var naCampanha = await _factory.EntrarNaCampanhaAsync(jogador, campanhaId);
        await using var doMestre = await ConexaoNoHub.AbrirAsync(_factory, mestre.AccessToken);
        await using var doJogador = await ConexaoNoHub.AbrirAsync(_factory, jogador.AccessToken);
        await doMestre.EntrarNaChamadaAsync(campanhaId, "m");
        await doJogador.EsperarAsync("CallChanged");
        var path = mestre.NovoAvatar();
        var url = _factory.Storage.ObterUrlPublica(path);

        // Act
        (await TrocarAsync(mestre, campanhaId, path)).StatusCode.ShouldBe(HttpStatusCode.OK);

        // Assert
        var evento = await naCampanha.EsperarAsync("MemberChanged");
        evento.GetProperty("type").GetString().ShouldBe("updated");
        evento.GetProperty("member").GetProperty("avatarUrl").GetString().ShouldBe(url);
        await doJogador.EsperarAsync("ConversationChanged");
        await doJogador.EsperarAsync("CallChanged", c => c.GetProperty("participants")[0].GetProperty("avatarUrl").GetString() == url);
    }

    [Fact]
    public async Task Remover_VoltaParaADoPerfil_EApagaOArquivo()
    {
        // Arrange
        var (_, jogador, campanhaId) = await MesaAsync();
        var doPerfil = await TrocarAFotoDoPerfilAsync(jogador);
        var (primeira, segunda) = (jogador.NovoAvatar(), jogador.NovoAvatar());
        await TrocarAsync(jogador, campanhaId, primeira);
        await TrocarAsync(jogador, campanhaId, segunda);
        _factory.Storage.Apagados.ShouldContain(primeira);
        _factory.Storage.Apagados.ShouldNotContain(segunda);

        // Act
        var resposta = await TrocarAsync(jogador, campanhaId, null);

        // Assert
        (await resposta.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("avatarUrl").GetString().ShouldBe(doPerfil);
        _factory.Storage.Apagados.ShouldContain(segunda);
        (await TrocarAsync(jogador, campanhaId, null)).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task SairDaCampanha_ApagaAFoto()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var path = jogador.NovoAvatar();
        await TrocarAsync(jogador, campanhaId, path);

        // Act
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);
        var remocao = await cliente.PostAsJsonAsync(
            $"/api/campaigns/{campanhaId}/members/{jogador.Id}/removal", new { characters = Array.Empty<object>(), documents = "delete" });

        // Assert
        remocao.IsSuccessStatusCode.ShouldBeTrue(await remocao.Content.ReadAsStringAsync());
        _factory.Storage.Apagados.ShouldContain(path);
    }

    [Fact]
    public async Task ExcluirACampanha_ApagaAsFotos()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var path = jogador.NovoAvatar();
        await TrocarAsync(jogador, campanhaId, path);
        var nome = (await LerAsync(mestre, $"/api/campaigns/{campanhaId}")).GetProperty("name").GetString();

        // Act
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);
        var pedido = new HttpRequestMessage(HttpMethod.Delete, $"/api/campaigns/{campanhaId}")
        {
            Content = System.Net.Http.Json.JsonContent.Create(new { confirmName = nome, confirmPhrase = "desejo excluir a campanha" }),
        };

        // Assert
        (await cliente.SendAsync(pedido)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        _factory.Storage.Apagados.ShouldContain(path);
    }

    [Fact]
    public async Task Trocar_FotoDeOutraPessoaOuDeFora_Recusa()
    {
        // Arrange
        var (mestre, jogador, campanhaId) = await MesaAsync();
        var estranho = await _factory.CriarUsuarioELogarAsync();

        // Act e Assert
        (await TrocarAsync(jogador, campanhaId, mestre.NovoAvatar())).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await TrocarAsync(estranho, campanhaId, estranho.NovoAvatar())).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }
}
