using System.Net;
using System.Net.Http.Json;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Mapas;

[Collection(IntegrationCollection.Name)]
public sealed class MapaTests(PostgresFixture postgres) : IDisposable
{
    private const string Frase = "desejo excluir a campanha";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Ver_SemMapaCriado_RetornaDesligadoSemImagemNemAlfinetes()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();

        // Act
        var mapa = await _factory.VerMapaAsync(jogador, mestre.Campanha);

        // Assert
        mapa.ShouldBe(new MapaResponse(false, null, []), new MapaIgual());
    }

    [Fact]
    public async Task Ver_QuemNaoParticipa_Retorna404()
    {
        // Arrange
        var (mestre, _) = await MesaAsync();
        var estranho = await _factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await _factory.GetAsync(estranho, MapaDeTeste.Mapa(mestre.Campanha));

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Mudar_Mestre_LigaComAImagem()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();

        // Act
        var imagem = await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);

        // Assert
        var mapa = await _factory.VerMapaAsync(jogador, mestre.Campanha);
        mapa.Ligado.ShouldBeTrue();
        mapa.ImagemUrl.ShouldBe(_factory.Storage.ObterUrlPublica(imagem));
    }

    [Fact]
    public async Task Mudar_Jogador_Retorna403()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();

        // Act
        var resposta = await _factory.MudarMapaAsync(
            jogador, mestre.Campanha, new { ligado = true, imagemPath = jogador.NovaImagemDeMapa() });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Mudar_QuemNaoParticipa_Retorna404()
    {
        // Arrange
        var (mestre, _) = await MesaAsync();
        var estranho = await _factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await _factory.MudarMapaAsync(estranho, mestre.Campanha, new { ligado = true });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Theory]
    [InlineData("outro-usuario")]
    [InlineData("capa")]
    public async Task Mudar_ImagemQueNaoEUmMapaDoMestre_Retorna400(string origem)
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        var imagem = origem == "capa" ? mestre.Logado.NovaImagemDeCampanha() : jogador.NovaImagemDeMapa();

        // Act
        var resposta = await _factory.MudarMapaAsync(mestre.Logado, mestre.Campanha, new { ligado = true, imagemPath = imagem });

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
        (await _factory.VerMapaAsync(mestre.Logado, mestre.Campanha)).ImagemUrl.ShouldBeNull();
    }

    [Fact]
    public async Task Mudar_TrocandoAImagem_ApagaOsAlfinetesEAImagemAntiga()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        var antiga = await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);
        (await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.2, 0.3)).StatusCode.ShouldBe(HttpStatusCode.OK);

        // Act
        var nova = mestre.Logado.NovaImagemDeMapa();
        var resposta = await _factory.MudarMapaAsync(mestre.Logado, mestre.Campanha, new { ligado = true, imagemPath = nova });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var mapa = await _factory.VerMapaAsync(jogador, mestre.Campanha);
        mapa.ImagemUrl.ShouldBe(_factory.Storage.ObterUrlPublica(nova));
        mapa.Alfinetes.ShouldBeEmpty();
        _factory.Storage.Apagados.ShouldBe([antiga]);
    }

    [Fact]
    public async Task Mudar_Desligando_GuardaAImagemEOsAlfinetes()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        var imagem = await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);
        await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.2, 0.3);

        // Act
        var resposta = await _factory.MudarMapaAsync(mestre.Logado, mestre.Campanha, new { ligado = false, imagemPath = imagem });

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var mapa = await _factory.VerMapaAsync(mestre.Logado, mestre.Campanha);
        mapa.Ligado.ShouldBeFalse();
        mapa.ImagemUrl.ShouldBe(_factory.Storage.ObterUrlPublica(imagem));
        mapa.Alfinetes.ShouldHaveSingleItem().FichaId.ShouldBe(ficha);
        _factory.Storage.Apagados.ShouldBeEmpty();
    }

    [Fact]
    public async Task Colocar_JogadorNaFichaDele_TodosVeemOAlfinete()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha, "Legolas");

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.25, 0.75);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var alfinete = (await resposta.Content.ReadFromJsonAsync<AlfineteResponse>())!;
        alfinete.FichaId.ShouldBe(ficha);
        alfinete.FichaNome.ShouldBe("Legolas");
        alfinete.Dono.ShouldBe(new DonoDoAlfineteResponse(jogador.Id, jogador.Dados.Nome, jogador.Dados.Nick, null));
        alfinete.Npc.ShouldBeFalse();
        (alfinete.X, alfinete.Y).ShouldBe((0.25, 0.75));
        alfinete.PodeMover.ShouldBeTrue();
        (await _factory.VerMapaAsync(mestre.Logado, mestre.Campanha)).Alfinetes.ShouldHaveSingleItem()
            .ShouldBe(alfinete, "o mestre também move qualquer alfinete");
    }

    [Fact]
    public async Task Ver_DonoComCorDosDados_LevaACorNoAlfinete()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        using (var cliente = _factory.CriarClienteAutenticado(jogador.AccessToken))
        {
            (await cliente.PutAsJsonAsync("/api/me/preferences", new { corDoDado = "#1c3a69" })).IsSuccessStatusCode.ShouldBeTrue();
        }

        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);
        await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.5, 0.5);

        // Act
        var mapa = await _factory.VerMapaAsync(mestre.Logado, mestre.Campanha);

        // Assert
        mapa.Alfinetes.ShouldHaveSingleItem().Dono.CorDoDado.ShouldBe("#1c3a69");
    }

    [Fact]
    public async Task Colocar_DeNovo_MoveOMesmoAlfinete()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);
        await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.1, 0.1);

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.9, 0.8);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var alfinete = (await _factory.VerMapaAsync(jogador, mestre.Campanha)).Alfinetes.ShouldHaveSingleItem();
        (alfinete.X, alfinete.Y).ShouldBe((0.9, 0.8));
    }

    [Fact]
    public async Task Colocar_JogadorNaFichaDeOutroJogador_Retorna403()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        var outro = await _factory.CriarUsuarioELogarAsync();
        await _factory.AdicionarJogadorAsync(mestre.Campanha, outro);
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var fichaDoOutro = await _factory.CriarFichaAsync(outro, mestre.Campanha);

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, fichaDoOutro, 0.5, 0.5);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Colocar_JogadorNoNpc_Retorna403()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var npc = await _factory.CriarFichaAsync(mestre.Logado, mestre.Campanha, "Goblin");

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, npc, 0.5, 0.5);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Colocar_QuemNaoParticipa_Retorna404()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);
        var estranho = await _factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(estranho, mestre.Campanha, ficha, 0.5, 0.5);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Colocar_FichaDeOutraCampanha_Retorna404()
    {
        // Arrange
        var (mestre, _) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var outraCampanha = (await _factory.CriarCampanhaAsync(mestre.Logado)).Id;
        var ficha = await _factory.CriarFichaAsync(mestre.Logado, outraCampanha);

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(mestre.Logado, mestre.Campanha, ficha, 0.5, 0.5);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Colocar_MestreNoNpcDele_ColocaComoNpc()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var npc = await _factory.CriarFichaAsync(mestre.Logado, mestre.Campanha, "Goblin");

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(mestre.Logado, mestre.Campanha, npc, 0.5, 0.5);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var visto = (await _factory.VerMapaAsync(jogador, mestre.Campanha)).Alfinetes.ShouldHaveSingleItem();
        visto.Npc.ShouldBeTrue();
        visto.PodeMover.ShouldBeFalse("o jogador não move o NPC");
    }

    [Fact]
    public async Task Colocar_MestreNaFichaDoJogadorSemAlfinete_Retorna403()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(mestre.Logado, mestre.Campanha, ficha, 0.5, 0.5);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Colocar_MestreMovendoOAlfineteDoJogador_Move()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);
        await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.1, 0.1);

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(mestre.Logado, mestre.Campanha, ficha, 0.6, 0.4);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        var alfinete = (await resposta.Content.ReadFromJsonAsync<AlfineteResponse>())!;
        (alfinete.X, alfinete.Y).ShouldBe((0.6, 0.4));
        alfinete.Dono.UserId.ShouldBe(jogador.Id);
    }

    [Fact]
    public async Task Colocar_MapaDesligado_Retorna409()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        var imagem = await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        await _factory.MudarMapaAsync(mestre.Logado, mestre.Campanha, new { ligado = false, imagemPath = imagem });
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.5, 0.5);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Colocar_MapaSemImagem_Retorna409()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.MudarMapaAsync(mestre.Logado, mestre.Campanha, new { ligado = true });
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.5, 0.5);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Conflict);
    }

    [Theory]
    [InlineData(-0.01, 0.5)]
    [InlineData(0.5, 1.01)]
    public async Task Colocar_ForaDaImagem_Retorna400(double x, double y)
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);

        // Act
        var resposta = await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, x, y);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Remover_DonoDaFicha_Retorna204ESomeDoMapa()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);
        await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.5, 0.5);

        // Act
        var resposta = await _factory.RemoverAlfineteAsync(jogador, mestre.Campanha, ficha);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await _factory.VerMapaAsync(jogador, mestre.Campanha)).Alfinetes.ShouldBeEmpty();
    }

    [Fact]
    public async Task Remover_MestreNoAlfineteDoJogador_Retorna204()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);
        await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.5, 0.5);

        // Act
        var resposta = await _factory.RemoverAlfineteAsync(mestre.Logado, mestre.Campanha, ficha);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task Remover_JogadorNoNpc_Retorna403EFica()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var npc = await _factory.CriarFichaAsync(mestre.Logado, mestre.Campanha);
        await _factory.ColocarAlfineteAsync(mestre.Logado, mestre.Campanha, npc, 0.5, 0.5);

        // Act
        var resposta = await _factory.RemoverAlfineteAsync(jogador, mestre.Campanha, npc);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.Forbidden);
        (await _factory.VerMapaAsync(jogador, mestre.Campanha)).Alfinetes.ShouldHaveSingleItem();
    }

    [Fact]
    public async Task Remover_QuemNaoParticipa_Retorna404()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);
        await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.5, 0.5);
        var estranho = await _factory.CriarUsuarioELogarAsync();

        // Act
        var resposta = await _factory.RemoverAlfineteAsync(estranho, mestre.Campanha, ficha);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Remover_FichaSemAlfinete_Retorna404()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha);

        // Act
        var resposta = await _factory.RemoverAlfineteAsync(jogador, mestre.Campanha, ficha);

        // Assert
        resposta.DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ExcluirFicha_ApagaOAlfineteDela()
    {
        // Arrange
        var (mestre, jogador) = await MesaAsync();
        await _factory.LigarMapaAsync(mestre.Logado, mestre.Campanha);
        var ficha = await _factory.CriarFichaAsync(jogador, mestre.Campanha, "Boromir");
        var outra = await _factory.CriarFichaAsync(jogador, mestre.Campanha, "Faramir");
        await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, ficha, 0.5, 0.5);
        await _factory.ColocarAlfineteAsync(jogador, mestre.Campanha, outra, 0.6, 0.6);

        // Act
        using var cliente = _factory.CriarClienteAutenticado(jogador.AccessToken);
        using var requisicao = new HttpRequestMessage(HttpMethod.Delete, $"/api/characters/{ficha}")
        {
            Content = JsonContent.Create(
                new { confirmacaoNome = "Boromir", confirmacaoFrase = "desejo excluir a ficha" }, options: JsonDoContrato.Opcoes),
        };
        var resposta = await cliente.SendAsync(requisicao);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await _factory.VerMapaAsync(jogador, mestre.Campanha)).Alfinetes.ShouldHaveSingleItem().FichaId.ShouldBe(outra);
    }

    [Fact]
    public async Task ExcluirCampanha_ApagaAImagemDoMapaDoStorage()
    {
        // Arrange
        var mestre = await _factory.CriarUsuarioELogarAsync();
        var criada = await _factory.CriarCampanhaAsync(mestre);
        var imagem = await _factory.LigarMapaAsync(mestre, criada.Id);

        // Act
        var resposta = await _factory.ExcluirAsync(mestre, criada.Id, criada.Nome, Frase);

        // Assert
        resposta.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        _factory.Storage.Apagados.ShouldBe([imagem]);
    }

    // O mestre com a campanha e um jogador nela.
    private async Task<(MestreDaMesa Mestre, UsuarioLogado Jogador)> MesaAsync()
    {
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var campanha = await _factory.CriarCampanhaAsync(mestre);
        await _factory.AdicionarJogadorAsync(campanha.Id, jogador);
        return (new MestreDaMesa(mestre, campanha.Id), jogador);
    }

    private sealed record MestreDaMesa(UsuarioLogado Logado, Guid Campanha);

    private sealed class MapaIgual : IEqualityComparer<MapaResponse>
    {
        public bool Equals(MapaResponse? a, MapaResponse? b) =>
            a is not null && b is not null && a.Ligado == b.Ligado && a.ImagemUrl == b.ImagemUrl && a.Alfinetes.SequenceEqual(b.Alfinetes);

        public int GetHashCode(MapaResponse mapa) => mapa.Ligado.GetHashCode();
    }
}
