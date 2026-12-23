using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Campanhas.TempoReal;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Musicas;

[Collection(IntegrationCollection.Name)]
public sealed class MusicaTests(PostgresFixture postgres) : IDisposable
{
    private const string Frase = "desejo excluir a campanha";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private static string Musicas(Guid campanhaId) => $"/api/campaigns/{campanhaId}/music";

    /// <summary>
    /// Um "MP3" pequeno: a etiqueta ID3 e bytes quaisquer (a API só confere o começo).
    /// </summary>
    private static byte[] Mp3(int tamanho = 4096)
    {
        var bytes = new byte[tamanho];
        "ID3"u8.CopyTo(bytes);
        return bytes;
    }

    private async Task<HttpResponseMessage> EnviarAsync(
        UsuarioLogado logado, Guid campanhaId, byte[] arquivo, string nome = "Taverna", int duracaoMs = 60_000)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        using var corpo = new ByteArrayContent(arquivo);
        corpo.Headers.ContentType = new MediaTypeHeaderValue("audio/mpeg");
        return await cliente.PostAsync($"{Musicas(campanhaId)}/tracks?name={Uri.EscapeDataString(nome)}&durationMs={duracaoMs}", corpo);
    }

    private async Task<JsonElement> EnviarOkAsync(UsuarioLogado mestre, Guid campanhaId, string nome = "Taverna", int duracaoMs = 60_000)
    {
        var resposta = await EnviarAsync(mestre, campanhaId, Mp3(), nome, duracaoMs);
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        return await resposta.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<HttpResponseMessage> ControlarAsync(UsuarioLogado logado, Guid campanhaId, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PutAsJsonAsync($"{Musicas(campanhaId)}/player", corpo);
    }

    private async Task<JsonElement> VerAsync(UsuarioLogado logado, Guid campanhaId)
    {
        var resposta = await _factory.GetAsync(logado, Musicas(campanhaId));
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        return await resposta.Content.ReadFromJsonAsync<JsonElement>();
    }

    [Fact]
    public async Task Enviar_Mestre_GuardaOArquivoEOMestreVeNaLista()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);

        // Act
        var musica = await EnviarOkAsync(mestre, campanha.Id, "  Batalha final ");

        // Assert
        musica.GetProperty("name").GetString().ShouldBe("Batalha final");
        musica.GetProperty("durationMs").GetInt32().ShouldBe(60_000);
        musica.GetProperty("sizeBytes").GetInt64().ShouldBe(4096);
        var url = musica.GetProperty("url").GetString()!;
        url.ShouldStartWith("/api/music/");
        url.ShouldEndWith(".mp3");
        File.Exists(Path.Combine(_factory.PastaDasMusicas, url["/api/music/".Length..])).ShouldBeTrue();

        var lista = await VerAsync(mestre, campanha.Id);
        lista.GetProperty("canControl").GetBoolean().ShouldBeTrue();
        lista.GetProperty("tracks").GetArrayLength().ShouldBe(1);
        lista.GetProperty("usedBytes").GetInt64().ShouldBe(4096);
        lista.GetProperty("limitBytes").GetInt64().ShouldBe(200L * 1024 * 1024);
    }

    [Fact]
    public async Task Enviar_Jogador_Retorna403()
    {
        // Arrange
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);

        // Act
        var resposta = await EnviarAsync(jogador, campanha.Id, Mp3());

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Enviar_QuemNaoParticipa_Retorna404()
    {
        // Arrange
        var (mestre, estranho) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);

        // Act / Assert
        (await EnviarAsync(estranho, campanha.Id, Mp3())).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.GetAsync(estranho, Musicas(campanha.Id))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Enviar_ArquivoQueNaoEAudio_Retorna400ENaoGuarda()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var png = new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0, 0 };

        // Act
        var resposta = await EnviarAsync(mestre, campanha.Id, png);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await VerAsync(mestre, campanha.Id)).GetProperty("tracks").GetArrayLength().ShouldBe(0);
    }

    [Fact]
    public async Task Enviar_MaisDe20MB_Retorna400()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);

        // Act
        var resposta = await EnviarAsync(mestre, campanha.Id, Mp3((20 * 1024 * 1024) + 1));

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await VerAsync(mestre, campanha.Id)).GetProperty("tracks").GetArrayLength().ShouldBe(0);
    }

    [Fact]
    public async Task Enviar_SemDuracaoOuNome_Retorna400()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);

        // Act / Assert
        (await EnviarAsync(mestre, campanha.Id, Mp3(), duracaoMs: 0)).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await EnviarAsync(mestre, campanha.Id, Mp3(), nome: " ")).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Baixar_SemLogin_DevolveOAudioComRange()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var url = (await EnviarOkAsync(mestre, campanha.Id)).GetProperty("url").GetString()!;
        using var anonimo = _factory.CreateClient();
        using var pedido = new HttpRequestMessage(HttpMethod.Get, url);
        pedido.Headers.Range = new RangeHeaderValue(0, 9);

        // Act
        using var resposta = await anonimo.SendAsync(pedido);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.PartialContent);
        resposta.Content.Headers.ContentType!.MediaType.ShouldBe("audio/mpeg");
        (await resposta.Content.ReadAsByteArrayAsync()).Length.ShouldBe(10);
    }

    [Theory]
    [InlineData("/api/music/naoexiste.mp3")]
    [InlineData("/api/music/..%2F..%2Fetc%2Fpasswd")]
    public async Task Baixar_NomeInvalido_Retorna404(string url)
    {
        using var anonimo = _factory.CreateClient();
        (await anonimo.GetAsync(url)).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Controlar_Mestre_TodosRecebemOEstadoEOJogadorNaoVeALista()
    {
        // Arrange
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        var musica = await EnviarOkAsync(mestre, campanha.Id);
        var musicaId = musica.GetProperty("id").GetGuid();
        await using var doJogador = await _factory.EntrarNaCampanhaAsync(jogador, campanha.Id);

        // Act
        var resposta = await ControlarAsync(mestre, campanha.Id, new { trackId = musicaId, playing = true, positionMs = 5000, repeat = "one" });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var evento = await doJogador.EsperarAsync("MusicChanged", e => e.GetProperty("player").GetProperty("playing").GetBoolean());
        evento.GetProperty("campaignId").GetGuid().ShouldBe(campanha.Id);
        evento.GetProperty("tracksChanged").GetBoolean().ShouldBeFalse();
        var tocador = evento.GetProperty("player");
        tocador.GetProperty("track").GetProperty("id").GetGuid().ShouldBe(musicaId);
        tocador.GetProperty("positionMs").GetInt32().ShouldBe(5000);
        tocador.GetProperty("repeat").GetString().ShouldBe("one");

        var visto = await VerAsync(jogador, campanha.Id);
        visto.GetProperty("canControl").GetBoolean().ShouldBeFalse();
        visto.GetProperty("tracks").GetArrayLength().ShouldBe(0);
        visto.GetProperty("usedBytes").GetInt64().ShouldBe(0);
        visto.GetProperty("player").GetProperty("track").GetProperty("id").GetGuid().ShouldBe(musicaId);
        visto.GetProperty("player").GetProperty("playing").GetBoolean().ShouldBeTrue();
    }

    [Fact]
    public async Task Controlar_Jogador_Retorna403()
    {
        // Arrange
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        var musicaId = (await EnviarOkAsync(mestre, campanha.Id)).GetProperty("id").GetGuid();

        // Act
        var resposta = await ControlarAsync(jogador, campanha.Id, new { trackId = musicaId, playing = true, repeat = "all" });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Controlar_MusicaDeOutraCampanha_Retorna404()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var outra = await _factory.CriarCampanhaAsync(mestre);
        var deOutra = (await EnviarOkAsync(mestre, outra.Id)).GetProperty("id").GetGuid();

        // Act
        var resposta = await ControlarAsync(mestre, campanha.Id, new { trackId = deOutra, playing = true, repeat = "all" });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Controlar_RepeticaoInvalida_Retorna400()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);

        // Act
        var resposta = await ControlarAsync(mestre, campanha.Id, new { trackId = (Guid?)null, playing = false, repeat = "loop" });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Avancar_MusicaAcabou_PassaParaAProximaUmaVezSo()
    {
        // Arrange
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        var primeira = (await EnviarOkAsync(mestre, campanha.Id, "Primeira", duracaoMs: 3000)).GetProperty("id").GetGuid();
        var segunda = (await EnviarOkAsync(mestre, campanha.Id, "Segunda")).GetProperty("id").GetGuid();
        var tocando = await (await ControlarAsync(
            mestre, campanha.Id, new { trackId = primeira, playing = true, positionMs = 2500, repeat = "all" })).Content.ReadFromJsonAsync<JsonElement>();
        var versao = tocando.GetProperty("version").GetInt32();
        using var cliente = _factory.CriarClienteAutenticado(jogador.AccessToken);

        // Act
        var r1 = await (await cliente.PostAsJsonAsync($"{Musicas(campanha.Id)}/player/advance", new { version = versao }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var r2 = await (await cliente.PostAsJsonAsync($"{Musicas(campanha.Id)}/player/advance", new { version = versao }))
            .Content.ReadFromJsonAsync<JsonElement>();

        // Assert
        r1.GetProperty("track").GetProperty("id").GetGuid().ShouldBe(segunda);
        r1.GetProperty("positionMs").GetInt32().ShouldBe(0);
        r2.GetProperty("track").GetProperty("id").GetGuid().ShouldBe(segunda);
        r2.GetProperty("version").GetInt32().ShouldBe(r1.GetProperty("version").GetInt32());
    }

    [Fact]
    public async Task MudarTransicao_Mestre_ValeParaTodosENaoMexeNaMusicaQueToca()
    {
        // Arrange
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        var musica = (await EnviarOkAsync(mestre, campanha.Id)).GetProperty("id").GetGuid();
        await ControlarAsync(mestre, campanha.Id, new { trackId = musica, playing = true, positionMs = 1000, repeat = "all" });
        var antes = (await VerAsync(jogador, campanha.Id)).GetProperty("player");
        using var doMestre = _factory.CriarClienteAutenticado(mestre.AccessToken);
        using var doJogador = _factory.CriarClienteAutenticado(jogador.AccessToken);
        var url = $"{Musicas(campanha.Id)}/player/transition";

        // Act
        var ok = await doMestre.PutAsJsonAsync(url, new { type = "fade", durationMs = 4000 });
        var negado = await doJogador.PutAsJsonAsync(url, new { type = "cut", durationMs = 0 });
        var tipoErrado = await doMestre.PutAsJsonAsync(url, new { type = "x", durationMs = 0 });
        var longa = await doMestre.PutAsJsonAsync(url, new { type = "fade", durationMs = 10_001 });

        // Assert
        ok.StatusCode.ShouldBe(HttpStatusCode.OK);
        negado.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        tipoErrado.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        longa.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        antes.GetProperty("transition").GetString().ShouldBe("cross");
        antes.GetProperty("transitionMs").GetInt32().ShouldBe(2500);
        var depois = (await VerAsync(jogador, campanha.Id)).GetProperty("player");
        depois.GetProperty("transition").GetString().ShouldBe("fade");
        depois.GetProperty("transitionMs").GetInt32().ShouldBe(4000);
        depois.GetProperty("track").GetProperty("id").GetGuid().ShouldBe(musica);
        depois.GetProperty("startedAt").GetDateTimeOffset().ShouldBe(antes.GetProperty("startedAt").GetDateTimeOffset());
    }

    [Fact]
    public async Task PorCima_Mestre_TocaMudaEPara_SemMexerNaPrincipal()
    {
        // Arrange
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        var principal = (await EnviarOkAsync(mestre, campanha.Id)).GetProperty("id").GetGuid();
        var chuva = (await EnviarOkAsync(mestre, campanha.Id, "Chuva")).GetProperty("id").GetGuid();
        await ControlarAsync(mestre, campanha.Id, new { trackId = principal, playing = true, positionMs = 0, repeat = "all" });
        using var doMestre = _factory.CriarClienteAutenticado(mestre.AccessToken);
        using var doJogador = _factory.CriarClienteAutenticado(jogador.AccessToken);
        var url = $"{Musicas(campanha.Id)}/player/layers/{chuva}";

        // Act
        var toca = await doMestre.PutAsJsonAsync(url, new { volume = 50, loop = true });
        var inicio = (await VerAsync(jogador, campanha.Id)).GetProperty("player").GetProperty("layers")[0];
        var muda = await doMestre.PutAsJsonAsync(url, new { volume = 20, loop = false });
        var mudado = (await VerAsync(jogador, campanha.Id)).GetProperty("player");
        var negado = await doJogador.DeleteAsync(url);
        var volumeErrado = await doMestre.PutAsJsonAsync(url, new { volume = 101, loop = false });
        var para = await (await doMestre.DeleteAsync(url)).Content.ReadFromJsonAsync<JsonElement>();

        // Assert
        toca.StatusCode.ShouldBe(HttpStatusCode.OK);
        muda.StatusCode.ShouldBe(HttpStatusCode.OK);
        negado.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        volumeErrado.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        inicio.GetProperty("track").GetProperty("name").GetString().ShouldBe("Chuva");
        inicio.GetProperty("volume").GetInt32().ShouldBe(50);
        var depois = mudado.GetProperty("layers")[0];
        depois.GetProperty("volume").GetInt32().ShouldBe(20);
        depois.GetProperty("loop").GetBoolean().ShouldBeFalse();
        depois.GetProperty("startedAt").GetDateTimeOffset().ShouldBe(inicio.GetProperty("startedAt").GetDateTimeOffset());
        mudado.GetProperty("track").GetProperty("id").GetGuid().ShouldBe(principal);
        para.GetProperty("layers").GetArrayLength().ShouldBe(0);
        para.GetProperty("playing").GetBoolean().ShouldBeTrue();
    }

    [Fact]
    public async Task PorCima_LimiteVideoEPararTudo()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);
        var video = (await (await cliente.PostAsJsonAsync(
            $"{Musicas(campanha.Id)}/tracks/youtube", new { videoId = "dQw4w9WgXcQ", name = "Vídeo", durationMs = 60_000 }))
            .Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        var camadas = $"{Musicas(campanha.Id)}/player/layers";
        var ids = new List<Guid>();
        for (var i = 0; i < 5; i++)
        {
            ids.Add((await EnviarOkAsync(mestre, campanha.Id, $"Som {i}")).GetProperty("id").GetGuid());
        }

        // Act
        var doVideo = await cliente.PutAsJsonAsync($"{camadas}/{video}", new { volume = 50, loop = true });
        foreach (var id in ids.Take(4))
        {
            (await cliente.PutAsJsonAsync($"{camadas}/{id}", new { volume = 50, loop = true })).StatusCode.ShouldBe(HttpStatusCode.OK);
        }

        var quinto = await cliente.PutAsJsonAsync($"{camadas}/{ids[4]}", new { volume = 50, loop = true });
        await cliente.DeleteAsync($"{Musicas(campanha.Id)}/tracks/{ids[0]}");
        var semOApagado = (await VerAsync(mestre, campanha.Id)).GetProperty("player").GetProperty("layers").GetArrayLength();
        var silencio = await (await cliente.DeleteAsync($"{Musicas(campanha.Id)}/player")).Content.ReadFromJsonAsync<JsonElement>();

        // Assert
        doVideo.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        quinto.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        semOApagado.ShouldBe(3);
        silencio.GetProperty("layers").GetArrayLength().ShouldBe(0);
        silencio.GetProperty("playing").GetBoolean().ShouldBeFalse();
    }

    [Fact]
    public async Task Avancar_Cruzando_AceitaAntesDoFim()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var primeira = (await EnviarOkAsync(mestre, campanha.Id, "Primeira")).GetProperty("id").GetGuid();
        var segunda = (await EnviarOkAsync(mestre, campanha.Id, "Segunda")).GetProperty("id").GetGuid();
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);
        await cliente.PutAsJsonAsync($"{Musicas(campanha.Id)}/player/transition", new { type = "cross", durationMs = 10_000 });
        var tocando = await (await ControlarAsync(
            mestre, campanha.Id, new { trackId = primeira, playing = true, positionMs = 50_000, repeat = "all" })).Content.ReadFromJsonAsync<JsonElement>();

        // Act
        var r = await (await cliente.PostAsJsonAsync(
            $"{Musicas(campanha.Id)}/player/advance", new { version = tocando.GetProperty("version").GetInt32() })).Content.ReadFromJsonAsync<JsonElement>();

        // Assert
        r.GetProperty("track").GetProperty("id").GetGuid().ShouldBe(segunda);
    }

    [Fact]
    public async Task Avancar_MusicaAindaNoMeio_NaoMuda()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var primeira = (await EnviarOkAsync(mestre, campanha.Id, "Primeira")).GetProperty("id").GetGuid();
        await EnviarOkAsync(mestre, campanha.Id, "Segunda");
        var tocando = await (await ControlarAsync(
            mestre, campanha.Id, new { trackId = primeira, playing = true, positionMs = 0, repeat = "all" })).Content.ReadFromJsonAsync<JsonElement>();
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);

        // Act
        var r = await (await cliente.PostAsJsonAsync(
            $"{Musicas(campanha.Id)}/player/advance", new { version = tocando.GetProperty("version").GetInt32() })).Content.ReadFromJsonAsync<JsonElement>();

        // Assert
        r.GetProperty("track").GetProperty("id").GetGuid().ShouldBe(primeira);
    }

    [Fact]
    public async Task Apagar_AMusicaQueToca_ParaParaTodosEApagaOArquivo()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var musica = await EnviarOkAsync(mestre, campanha.Id);
        var musicaId = musica.GetProperty("id").GetGuid();
        var arquivo = Path.Combine(_factory.PastaDasMusicas, musica.GetProperty("url").GetString()!["/api/music/".Length..]);
        await ControlarAsync(mestre, campanha.Id, new { trackId = musicaId, playing = true, repeat = "all" });
        await using var doMestre = await _factory.EntrarNaCampanhaAsync(mestre, campanha.Id);

        // Act
        var resposta = await _factory.DeleteAsync(mestre, $"{Musicas(campanha.Id)}/tracks/{musicaId}");

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        File.Exists(arquivo).ShouldBeFalse();
        var evento = await doMestre.EsperarAsync("MusicChanged");
        evento.GetProperty("tracksChanged").GetBoolean().ShouldBeTrue();
        evento.GetProperty("player").GetProperty("track").ValueKind.ShouldBe(JsonValueKind.Null);
        evento.GetProperty("player").GetProperty("playing").GetBoolean().ShouldBeFalse();
    }

    [Fact]
    public async Task Renomear_Mestre_MudaONome()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var musicaId = (await EnviarOkAsync(mestre, campanha.Id)).GetProperty("id").GetGuid();
        using var cliente = _factory.CriarClienteAutenticado(mestre.AccessToken);

        // Act
        var resposta = await cliente.PutAsJsonAsync($"{Musicas(campanha.Id)}/tracks/{musicaId}", new { name = "Floresta" });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        (await VerAsync(mestre, campanha.Id)).GetProperty("tracks")[0].GetProperty("name").GetString().ShouldBe("Floresta");
    }

    private async Task<HttpResponseMessage> AdicionarVideoAsync(
        UsuarioLogado logado, Guid campanhaId, string? videoId = "dQw4w9WgXcQ", string? nome = "Tempestade", int duracaoMs = 60_000)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PostAsJsonAsync(
            $"{Musicas(campanhaId)}/tracks/youtube", new { videoId, name = nome, durationMs = duracaoMs });
    }

    [Fact]
    public async Task Youtube_Mestre_EntraNaListaTocaEApaga()
    {
        // Arrange
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        await EnviarOkAsync(mestre, campanha.Id);

        // Act
        var resposta = await AdicionarVideoAsync(mestre, campanha.Id, nome: " Tempestade ");

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        var video = await resposta.Content.ReadFromJsonAsync<JsonElement>();
        var id = video.GetProperty("id").GetGuid();
        video.GetProperty("name").GetString().ShouldBe("Tempestade");
        video.GetProperty("youtubeId").GetString().ShouldBe("dQw4w9WgXcQ");
        video.GetProperty("url").ValueKind.ShouldBe(JsonValueKind.Null);

        var lista = await VerAsync(mestre, campanha.Id);
        lista.GetProperty("tracks").GetArrayLength().ShouldBe(2);
        lista.GetProperty("tracks")[0].GetProperty("youtubeId").ValueKind.ShouldBe(JsonValueKind.Null);
        lista.GetProperty("usedBytes").GetInt64().ShouldBe(4096);

        (await ControlarAsync(mestre, campanha.Id, new { trackId = id, playing = true, repeat = "all" })).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await VerAsync(jogador, campanha.Id)).GetProperty("player").GetProperty("track").GetProperty("youtubeId").GetString()
            .ShouldBe("dQw4w9WgXcQ");

        (await _factory.DeleteAsync(mestre, $"{Musicas(campanha.Id)}/tracks/{id}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await VerAsync(mestre, campanha.Id)).GetProperty("tracks").GetArrayLength().ShouldBe(1);
    }

    [Fact]
    public async Task Youtube_Jogador_Retorna403()
    {
        // Arrange
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);

        // Act / Assert
        (await AdicionarVideoAsync(jogador, campanha.Id)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Theory]
    [InlineData(null, "Tempestade", 60_000)]
    [InlineData("curto", "Tempestade", 60_000)]
    [InlineData("dQw4w9WgXc\"", "Tempestade", 60_000)]
    [InlineData("dQw4w9WgXcQ", " ", 60_000)]
    [InlineData("dQw4w9WgXcQ", "Tempestade", 0)]
    public async Task Youtube_DadosInvalidos_Retorna400(string? videoId, string nome, int duracaoMs)
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);

        // Act / Assert
        (await AdicionarVideoAsync(mestre, campanha.Id, videoId, nome, duracaoMs)).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await VerAsync(mestre, campanha.Id)).GetProperty("tracks").GetArrayLength().ShouldBe(0);
    }

    [Fact]
    public async Task ExcluirCampanha_ApagaOsArquivosDasMusicas()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        var url = (await EnviarOkAsync(mestre, campanha.Id)).GetProperty("url").GetString()!;
        var arquivo = Path.Combine(_factory.PastaDasMusicas, url["/api/music/".Length..]);
        (await AdicionarVideoAsync(mestre, campanha.Id)).StatusCode.ShouldBe(HttpStatusCode.Created);

        // Act
        (await _factory.ExcluirAsync(mestre, campanha.Id, campanha.Nome, Frase)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        // Assert
        File.Exists(arquivo).ShouldBeFalse();
    }
}
