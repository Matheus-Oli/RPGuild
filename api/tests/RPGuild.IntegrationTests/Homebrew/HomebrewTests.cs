using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Infra;
using RPGuild.IntegrationTests.Mapas;

namespace RPGuild.IntegrationTests.Homebrew;

[Collection(IntegrationCollection.Name)]
public sealed class HomebrewTests(PostgresFixture postgres) : IDisposable
{
    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Listar_Jogador_SoVeOQueOMestreLiberou()
    {
        var (mestre, jogador, campanha) = await MesaAsync();
        var id = await CriarAsync(mestre, campanha, "weapon", "Bengala-espada", new { damage = "1d6" });

        (await ListarAsync(jogador, campanha)).GetArrayLength().ShouldBe(0);
        (await ListarAsync(mestre, campanha)).GetArrayLength().ShouldBe(1);

        (await PutAsync(mestre, $"{Url(campanha)}/{id}/visibility", new { visible = true })).StatusCode.ShouldBe(HttpStatusCode.OK);
        var liberada = (await ListarAsync(jogador, campanha)).EnumerateArray().Single();
        liberada.GetProperty("name").GetString().ShouldBe("Bengala-espada");
        liberada.GetProperty("data").GetProperty("damage").GetString().ShouldBe("1d6");

        (await PutAsync(mestre, $"{Url(campanha)}/{id}/visibility", new { visible = false })).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await ListarAsync(jogador, campanha)).GetArrayLength().ShouldBe(0);
    }

    [Fact]
    public async Task Mudar_JogadorOuQuemNaoParticipa_NaoPode()
    {
        var (mestre, jogador, campanha) = await MesaAsync();
        var estranho = await _factory.CriarUsuarioELogarAsync();
        var id = await CriarAsync(mestre, campanha, "item", "Amuleto", new { notes = "" });
        var ficha = await _factory.CriarFichaAsync(jogador, campanha);
        var corpo = new { type = "item", name = "Meu", data = new { } };

        (await PostAsync(jogador, Url(campanha), corpo)).DeveSerProblema(HttpStatusCode.Forbidden);
        (await PutAsync(jogador, $"{Url(campanha)}/{id}", corpo)).DeveSerProblema(HttpStatusCode.Forbidden);
        (await PutAsync(jogador, $"{Url(campanha)}/{id}/visibility", new { visible = true })).DeveSerProblema(HttpStatusCode.Forbidden);
        (await PostAsync(jogador, $"{Url(campanha)}/{id}/give", new { characterId = ficha })).DeveSerProblema(HttpStatusCode.Forbidden);
        (await _factory.DeleteAsync(jogador, $"{Url(campanha)}/{id}")).DeveSerProblema(HttpStatusCode.Forbidden);
        (await _factory.GetAsync(estranho, Url(campanha))).DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Dar_PoeUmaCopiaNaFicha_QueNaoMudaDepois()
    {
        var (mestre, jogador, campanha) = await MesaAsync();
        var ficha = await _factory.CriarFichaAsync(jogador, campanha);
        var id = await CriarAsync(mestre, campanha, "weapon", "Bengala-espada", new { damage = "1d6" });

        (await PostAsync(mestre, $"{Url(campanha)}/{id}/give", new { characterId = ficha })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await PostAsync(mestre, $"{Url(campanha)}/{id}/give", new { characterId = ficha })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await PutAsync(mestre, $"{Url(campanha)}/{id}", new { name = "Outra", data = new { damage = "2d6" } })).StatusCode.ShouldBe(HttpStatusCode.OK);
        (await _factory.DeleteAsync(mestre, $"{Url(campanha)}/{id}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        var armas = (await JsonAsync(await _factory.GetAsync(jogador, $"/api/characters/{ficha}")))
            .GetProperty("data").GetProperty("weapons").EnumerateArray().ToList();
        armas.Count.ShouldBe(2);
        armas.ShouldAllBe(a => a.GetProperty("name").GetString() == "Bengala-espada" && a.GetProperty("damage").GetString() == "1d6");
        armas.Select(a => a.GetProperty("id").GetString()).Distinct().Count().ShouldBe(2);
    }

    [Fact]
    public async Task Dar_OcupacaoOuFichaDeOutraCampanha_Recusa()
    {
        var (mestre, jogador, campanha) = await MesaAsync();
        var (_, jogadorDeFora, outra) = await MesaAsync();
        var ficha = await _factory.CriarFichaAsync(jogador, campanha);
        var deFora = await _factory.CriarFichaAsync(jogadorDeFora, outra);
        var ocupacao = await CriarAsync(mestre, campanha, "occupation", "Caçador de relíquias", new { });
        var item = await CriarAsync(mestre, campanha, "item", "Amuleto", new { });

        (await PostAsync(mestre, $"{Url(campanha)}/{ocupacao}/give", new { characterId = ficha })).DeveSerProblema(HttpStatusCode.Conflict);
        (await PostAsync(mestre, $"{Url(campanha)}/{item}/give", new { characterId = deFora })).DeveSerProblema(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Dar_NoDnd_PoeAsPartesNasListasDeDentro()
    {
        var (mestre, jogador, campanha) = await MesaAsync("dnd2024");
        var ficha = await _factory.CriarFichaAsync(jogador, campanha);
        var id = await CriarAsync(mestre, campanha, "feat", "Pé leve", new { slug = "hb-1", category = "general" });
        var talento = new { @ref = new { type = "feat", slug = "hb-1", origin = "homebrew" }, source = "homebrew" };
        var corpo = new
        {
            characterId = ficha,
            entries = new object[]
            {
                new { list = "homebrew", data = new { slug = "hb-1", type = "feat", name = "Pé leve" } },
                new { list = "feats", data = talento },
                new { list = "inventory.equipment", data = new { name = "Botas" } },
            },
        };

        (await PostAsync(mestre, $"{Url(campanha)}/{id}/give", corpo)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await PostAsync(mestre, $"{Url(campanha)}/{id}/give", corpo)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        var dados = (await JsonAsync(await _factory.GetAsync(jogador, $"/api/characters/{ficha}"))).GetProperty("data");
        dados.GetProperty("homebrew").GetArrayLength().ShouldBe(1);
        dados.GetProperty("feats").EnumerateArray().Select(t => t.GetProperty("id").GetString()).Distinct().Count().ShouldBe(2);
        dados.GetProperty("inventory").GetProperty("equipment").GetArrayLength().ShouldBe(2);
    }

    [Fact]
    public async Task Dar_ForaDasListasDoSistemaOuSemPartes_Recusa()
    {
        var (mestre, jogador, campanha) = await MesaAsync("fu");
        var ficha = await _factory.CriarFichaAsync(jogador, campanha);
        var arma = await CriarAsync(mestre, campanha, "weapon", "Lâmina do farol", new { });
        var classe = await CriarAsync(mestre, campanha, "class", "Guardião do farol", new { });
        object Corpo(string lista) => new { characterId = ficha, entries = new[] { new { list = lista, data = new { name = "X" } } } };

        (await PostAsync(mestre, $"{Url(campanha)}/{arma}/give", Corpo("inventory.items"))).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await PostAsync(mestre, $"{Url(campanha)}/{arma}/give", Corpo("level"))).DeveSerProblema(HttpStatusCode.BadRequest);
        (await PostAsync(mestre, $"{Url(campanha)}/{arma}/give", new { characterId = ficha })).DeveSerProblema(HttpStatusCode.BadRequest);
        (await PostAsync(mestre, $"{Url(campanha)}/{classe}/give", Corpo("inventory.items"))).DeveSerProblema(HttpStatusCode.Conflict);
    }

    [Theory]
    [InlineData("coc", "species")]
    [InlineData("dnd2024", "occupation")]
    [InlineData("fu", "feat")]
    public async Task Criar_TipoDeOutroSistema_Recusa(string sistema, string tipo)
    {
        var (mestre, _, campanha) = await MesaAsync(sistema);
        (await PostAsync(mestre, Url(campanha), new { type = tipo, name = "X", data = new { } })).DeveSerProblema(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Criar_Invalida_Recusa()
    {
        var (mestre, _, campanha) = await MesaAsync();

        (await PostAsync(mestre, Url(campanha), new { type = "monster", name = "X", data = new { } })).DeveSerProblema(HttpStatusCode.BadRequest);
        (await PostAsync(mestre, Url(campanha), new { type = "item", name = " ", data = new { } })).DeveSerProblema(HttpStatusCode.BadRequest);
        (await PostAsync(mestre, Url(campanha), new { type = "item", name = "X", data = "texto" })).DeveSerProblema(HttpStatusCode.BadRequest);
    }

    private static string Url(Guid campanhaId) => $"/api/campaigns/{campanhaId}/homebrew";

    private async Task<(UsuarioLogado Mestre, UsuarioLogado Jogador, Guid Campanha)> MesaAsync(string sistema = "coc")
    {
        var (mestre, jogador) = await _factory.CriarDoisUsuariosLogadosAsync();
        var resposta = await _factory.CriarAsync(mestre, new { nome = "Mesa de teste", descricao = "Uma aventura.", sistema });
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        var campanha = (await JsonAsync(resposta)).GetProperty("id").GetGuid();
        await _factory.AdicionarJogadorAsync(campanha, jogador);
        return (mestre, jogador, campanha);
    }

    private async Task<Guid> CriarAsync(UsuarioLogado mestre, Guid campanha, string tipo, string nome, object dados)
    {
        var resposta = await PostAsync(mestre, Url(campanha), new { type = tipo, name = nome, data = dados });
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        var criada = await JsonAsync(resposta);
        criada.GetProperty("visible").GetBoolean().ShouldBeFalse();
        return criada.GetProperty("id").GetGuid();
    }

    private async Task<JsonElement> ListarAsync(UsuarioLogado logado, Guid campanha)
    {
        var resposta = await _factory.GetAsync(logado, Url(campanha));
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        return await JsonAsync(resposta);
    }

    private async Task<HttpResponseMessage> PostAsync(UsuarioLogado logado, string url, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PostAsJsonAsync(url, corpo);
    }

    private async Task<HttpResponseMessage> PutAsync(UsuarioLogado logado, string url, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PutAsJsonAsync(url, corpo);
    }

    private static async Task<JsonElement> JsonAsync(HttpResponseMessage resposta) =>
        JsonDocument.Parse(await resposta.Content.ReadAsStringAsync()).RootElement;
}
