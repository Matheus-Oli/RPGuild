using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Oficina;

[Collection(IntegrationCollection.Name)]
public sealed class OficinaTests(PostgresFixture postgres) : IDisposable
{
    private const string Url = "/api/workshop";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Privada_SoAbrePeloLink_ENaoApareceNoPerfil()
    {
        var (autor, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        var item = await PublicarAsync(autor, "Lâmina de vidro", publica: false);
        var nick = item.GetProperty("author").GetProperty("nick").GetString();

        (await GetAsync(outro, $"{Url}/users/{nick}")).GetArrayLength().ShouldBe(0);
        (await GetAsync(outro, $"/api/users/{nick}")).GetProperty("workshopCount").GetInt32().ShouldBe(0);

        var peloLink = await GetAsync(outro, $"{Url}/link/{Codigo(item)}");
        peloLink.GetProperty("name").GetString().ShouldBe("Lâmina de vidro");
        peloLink.GetProperty("isMine").GetBoolean().ShouldBeFalse();

        await OkAsync(PutAsync(autor, $"{Url}/{Id(item)}/visibility", new { @public = true }));
        (await GetAsync(outro, $"{Url}/users/{nick}")).GetArrayLength().ShouldBe(1);
        (await GetAsync(outro, $"/api/users/{nick}")).GetProperty("workshopCount").GetInt32().ShouldBe(1);
    }

    [Fact]
    public async Task Comunidade_SoAsPublicas_ComFiltroBuscaEOrdem()
    {
        var (autor, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        // O banco é o mesmo para os outros testes: a marca separa as daqui.
        var marca = Guid.NewGuid().ToString("N")[..8];
        var antiga = await PublicarAsync(autor, $"Lâmina {marca}", publica: true);
        await PublicarAsync(autor, $"Escondida {marca}", publica: false);
        await PublicarAsync(autor, $"Bengala {marca}", publica: true);
        await OkAsync(PostAsync(outro, $"{Url}/link/{Codigo(antiga)}/save", new { }));

        (await NomesAsync($"search={marca}")).ShouldBe([$"Bengala {marca}", $"Lâmina {marca}"]);
        (await NomesAsync($"search={marca}&sort=popular")).ShouldBe([$"Lâmina {marca}", $"Bengala {marca}"]);
        (await NomesAsync($"search=LAMINA {marca}&system=coc&type=weapon")).ShouldBe([$"Lâmina {marca}"]);
        (await NomesAsync($"search={marca}&type=spell")).ShouldBeEmpty();
        (await NomesAsync($"search={marca}&system=fu")).ShouldBeEmpty();
        (await NomesAsync("search=%25" + marca)).ShouldBeEmpty();

        var nick = antiga.GetProperty("author").GetProperty("nick").GetString();
        (await NomesAsync($"search={nick}")).Count.ShouldBe(2);

        (await NomesAsync($"search={marca}&friends=true")).ShouldBeEmpty();
        await _factory.TornarAmigosAsync(outro, autor);
        (await NomesAsync($"search={marca}&friends=true")).Count.ShouldBe(2);
        (await _factory.GetAsync(outro, $"{Url}/community?system=nada")).DeveSerProblema(HttpStatusCode.BadRequest);

        async Task<List<string>> NomesAsync(string filtro) =>
            [.. (await GetAsync(outro, $"{Url}/community?{filtro}")).GetProperty("items").EnumerateArray().Select(i => i.GetProperty("name").GetString()!)];
    }

    [Fact]
    public async Task Comunidade_VemEmPaginas()
    {
        var (autor, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        var marca = Guid.NewGuid().ToString("N")[..8];
        for (var i = 0; i < 25; i++)
        {
            await PublicarAsync(autor, $"{marca} {i}", publica: true);
        }

        var primeira = await GetAsync(outro, $"{Url}/community?search={marca}");
        primeira.GetProperty("items").GetArrayLength().ShouldBe(24);
        primeira.GetProperty("hasMore").GetBoolean().ShouldBeTrue();
        var segunda = await GetAsync(outro, $"{Url}/community?search={marca}&page=2");
        segunda.GetProperty("items").EnumerateArray().Single().GetProperty("name").GetString().ShouldBe($"{marca} 0");
        segunda.GetProperty("hasMore").GetBoolean().ShouldBeFalse();
    }

    [Fact]
    public async Task Link_SemLogin_Pede401()
    {
        var autor = await _factory.CriarUsuarioELogarAsync();
        var item = await PublicarAsync(autor, "Lâmina", publica: true);

        using var cliente = _factory.CreateClient();
        (await cliente.GetAsync($"{Url}/link/{Codigo(item)}")).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Salvar_ContaUmaVezPorPessoa_ETirarDesconta()
    {
        var (autor, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        var item = await PublicarAsync(autor, "Lâmina", publica: true);
        var salvar = $"{Url}/link/{Codigo(item)}/save";

        (await PostAsync(autor, salvar, new { })).DeveSerProblema(HttpStatusCode.Conflict);

        await OkAsync(PostAsync(outro, salvar, new { }));
        var salvo = await OkAsync(PostAsync(outro, salvar, new { }));
        salvo.GetProperty("saves").GetInt32().ShouldBe(1);

        (await _factory.DeleteAsync(outro, $"{Url}/saves/{salvo.GetProperty("saveId").GetGuid()}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        var depois = await GetAsync(outro, $"{Url}/link/{Codigo(item)}");
        depois.GetProperty("saves").GetInt32().ShouldBe(0);
        depois.GetProperty("saveId").ValueKind.ShouldBe(JsonValueKind.Null);
    }

    [Fact]
    public async Task Editar_NaoMudaACopia_AvisaUmaVez_EAPessoaAtualizaSeQuiser()
    {
        var (autor, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        var item = await PublicarAsync(autor, "Lâmina", publica: true);
        await OkAsync(PostAsync(outro, $"{Url}/link/{Codigo(item)}/save", new { }));

        // Salvar sem mudar nada não avisa ninguém.
        await OkAsync(PutAsync(autor, $"{Url}/{Id(item)}", new { name = "Lâmina", data = new { damage = "1d6" } }));
        (await AvisosAsync(outro)).ShouldBe(0);

        await OkAsync(PutAsync(autor, $"{Url}/{Id(item)}", new { name = "Lâmina", data = new { damage = "2d6" } }));
        await OkAsync(PutAsync(autor, $"{Url}/{Id(item)}", new { name = "Lâmina longa", data = new { damage = "3d6" } }));
        (await AvisosAsync(outro)).ShouldBe(1);

        var salvo = (await GetAsync(outro, $"{Url}/saves")).EnumerateArray().Single();
        salvo.GetProperty("name").GetString().ShouldBe("Lâmina");
        salvo.GetProperty("data").GetProperty("damage").GetString().ShouldBe("1d6");
        salvo.GetProperty("hasUpdate").GetBoolean().ShouldBeTrue();

        (await PutAsync(outro, $"{Url}/saves/{Id(salvo)}/update", new { })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        salvo = (await GetAsync(outro, $"{Url}/saves")).EnumerateArray().Single();
        salvo.GetProperty("name").GetString().ShouldBe("Lâmina longa");
        salvo.GetProperty("hasUpdate").GetBoolean().ShouldBeFalse();

        await OkAsync(PutAsync(autor, $"{Url}/{Id(item)}", new { name = "Lâmina", data = new { damage = "4d6" } }));
        (await AvisosAsync(outro)).ShouldBe(2);
    }

    [Fact]
    public async Task Apagar_ACopiaDeQuemSalvouFica()
    {
        var (autor, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        var item = await PublicarAsync(autor, "Lâmina", publica: true);
        await OkAsync(PostAsync(outro, $"{Url}/link/{Codigo(item)}/save", new { }));

        (await _factory.DeleteAsync(outro, $"{Url}/{Id(item)}")).DeveSerProblema(HttpStatusCode.NotFound);
        (await _factory.DeleteAsync(autor, $"{Url}/{Id(item)}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        var salvo = (await GetAsync(outro, $"{Url}/saves")).EnumerateArray().Single();
        salvo.GetProperty("deleted").GetBoolean().ShouldBeTrue();
        salvo.GetProperty("data").GetProperty("damage").GetString().ShouldBe("1d6");
        (await PutAsync(outro, $"{Url}/saves/{Id(salvo)}/update", new { })).DeveSerProblema(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task LevarParaACampanha_PoeAsMinhasEAsSalvas_EscondidasESemRepetir()
    {
        var (mestre, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        var minha = await PublicarAsync(mestre, "Lâmina", publica: false);
        var deOutro = await PublicarAsync(outro, "Escama", publica: true);
        await OkAsync(PostAsync(mestre, $"{Url}/link/{Codigo(deOutro)}/save", new { }));
        var salva = (await GetAsync(mestre, $"{Url}/saves")).EnumerateArray().Single();
        var campanha = await CampanhaAsync(mestre, "coc");
        var corpo = new { items = new[] { Id(minha) }, saves = new[] { Id(salva) } };

        var levadas = await OkAsync(PostAsync(mestre, Levar(campanha), corpo));
        levadas.GetProperty("added").GetInt32().ShouldBe(2);
        levadas = await OkAsync(PostAsync(mestre, Levar(campanha), corpo));
        levadas.GetProperty("added").GetInt32().ShouldBe(0);
        levadas.GetProperty("skipped").GetInt32().ShouldBe(2);

        var homebrew = (await GetAsync(mestre, $"/api/campaigns/{campanha}/homebrew")).EnumerateArray().ToList();
        homebrew.Select(c => c.GetProperty("name").GetString()).ShouldBe(["Escama", "Lâmina"]);
        homebrew.ShouldAllBe(c => !c.GetProperty("visible").GetBoolean());

        (await GetAsync(mestre, $"/api/campaigns/{campanha}")).GetProperty("ruleOptions").GetProperty("optionalRules")
            .EnumerateArray().Select(r => r.GetString()).ShouldBe(["coc.spendLuck", "coc.recoverLuck", "homebrew"]);
    }

    [Fact]
    public async Task LevarParaACampanha_DeOutroSistemaOuSemSerMestre_Recusa()
    {
        var (mestre, outro) = await _factory.CriarDoisUsuariosLogadosAsync();
        var minha = await PublicarAsync(mestre, "Lâmina", publica: false);
        var corpo = new { items = new[] { Id(minha) } };

        (await PostAsync(mestre, Levar(await CampanhaAsync(mestre, "dnd2024")), corpo)).DeveSerProblema(HttpStatusCode.BadRequest);
        (await PostAsync(outro, Levar(await CampanhaAsync(mestre, "coc")), corpo)).DeveSerProblema(HttpStatusCode.NotFound);

        // O id de um item alheio não leva nada.
        var campanhaDoOutro = await CampanhaAsync(outro, "coc");
        (await OkAsync(PostAsync(outro, Levar(campanhaDoOutro), corpo))).GetProperty("added").GetInt32().ShouldBe(0);
        (await PostAsync(outro, Levar(campanhaDoOutro), new { })).DeveSerProblema(HttpStatusCode.BadRequest);
    }

    [Theory]
    [InlineData("coc", "class")]
    [InlineData("fu", "subclass")]
    [InlineData("dnd2024", "occupation")]
    [InlineData("t20", "weapon")]
    public async Task Publicar_TipoQueOSistemaNaoTem_Recusa(string sistema, string tipo)
    {
        var autor = await _factory.CriarUsuarioELogarAsync();
        (await PostAsync(autor, Url, new { system = sistema, type = tipo, name = "X", data = new { }, @public = true }))
            .DeveSerProblema(HttpStatusCode.BadRequest);
    }

    [Theory]
    [InlineData("class")]
    [InlineData("subclass")]
    public async Task Publicar_ClasseESubclasseDeDnd_Aceita(string tipo)
    {
        var autor = await _factory.CriarUsuarioELogarAsync();
        (await PostAsync(autor, Url, new { system = "dnd2024", type = tipo, name = "X", data = new { }, @public = true }))
            .StatusCode.ShouldBe(HttpStatusCode.Created);
    }

    private static Guid Id(JsonElement item) => item.GetProperty("id").GetGuid();

    private static string Codigo(JsonElement item) => item.GetProperty("code").GetString()!;

    private static string Levar(Guid campanha) => $"/api/campaigns/{campanha}/homebrew/from-workshop";

    private async Task<JsonElement> PublicarAsync(UsuarioLogado autor, string nome, bool publica)
    {
        var resposta = await PostAsync(
            autor, Url, new { system = "coc", type = "weapon", name = nome, data = new { damage = "1d6" }, @public = publica });
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        return await JsonAsync(resposta);
    }

    private async Task<Guid> CampanhaAsync(UsuarioLogado mestre, string sistema)
    {
        var resposta = await _factory.CriarAsync(mestre, new { nome = "Mesa de teste", descricao = "Uma aventura.", sistema });
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        return Id(await JsonAsync(resposta));
    }

    private async Task<int> AvisosAsync(UsuarioLogado logado) =>
        (await GetAsync(logado, "/api/notifications")).GetProperty("items").EnumerateArray()
            .Count(n => n.GetProperty("type").GetString() == "workshop_item_updated");

    private async Task<JsonElement> GetAsync(UsuarioLogado logado, string url) => await OkAsync(_factory.GetAsync(logado, url));

    private static async Task<JsonElement> OkAsync(Task<HttpResponseMessage> pedido)
    {
        var resposta = await pedido;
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
