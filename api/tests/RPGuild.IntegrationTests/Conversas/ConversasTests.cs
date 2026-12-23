using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RPGuild.Application.Conversas;
using RPGuild.IntegrationTests.Infra;
using RPGuild.IntegrationTests.Taberna;

namespace RPGuild.IntegrationTests.Conversas;

[Collection(IntegrationCollection.Name)]
public sealed class ConversasTests(PostgresFixture postgres) : IDisposable
{
    private const string Raiz = "/api/conversations";

    private readonly RPGuildApiFactory _factory = new(postgres);

    public void Dispose() => _factory.Dispose();

    private static string Mensagens(Guid id) => $"{Raiz}/{id}/messages";

    private async Task<HttpResponseMessage> PostAsync(UsuarioLogado quem, string url, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(quem.AccessToken);
        return await cliente.PostAsJsonAsync(url, corpo);
    }

    private static async Task<JsonElement> LerAsync(HttpResponseMessage resposta, HttpStatusCode esperado = HttpStatusCode.OK)
    {
        resposta.StatusCode.ShouldBe(esperado);
        return await resposta.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<Guid> AbrirAsync(UsuarioLogado quem, UsuarioLogado com) =>
        (await LerAsync(await PostAsync(quem, $"{Raiz}/direct", new { userId = com.Id }))).GetProperty("id").GetGuid();

    private async Task<Guid> EscreverAsync(UsuarioLogado quem, Guid conversa, string texto) =>
        (await LerAsync(await PostAsync(quem, Mensagens(conversa), new { texto }), HttpStatusCode.Created)).GetProperty("id").GetGuid();

    private async Task<List<JsonElement>> ConversasDeAsync(UsuarioLogado quem) =>
        [.. (await LerAsync(await _factory.GetAsync(quem, Raiz))).EnumerateArray()];

    private async Task<List<JsonElement>> MensagensDeAsync(UsuarioLogado quem, Guid conversa) =>
        [.. (await LerAsync(await _factory.GetAsync(quem, Mensagens(conversa)))).GetProperty("items").EnumerateArray()];

    private async Task<(UsuarioLogado A, UsuarioLogado B, UsuarioLogado C)> AmigosAsync()
    {
        var u = await _factory.CriarUsuariosLogadosAsync(3);
        await _factory.TornarAmigosAsync(u[0], u[1]);
        await _factory.TornarAmigosAsync(u[0], u[2]);
        return (u[0], u[1], u[2]);
    }

    private async Task<Guid> GrupoAsync(UsuarioLogado dono, params UsuarioLogado[] membros) =>
        (await LerAsync(
            await PostAsync(dono, $"{Raiz}/groups", new { nome = " Mesa de sexta ", userIds = membros.Select(m => m.Id) }), HttpStatusCode.Created))
        .GetProperty("id").GetGuid();

    [Fact]
    public async Task Abrir_NaoSaoAmigosOuConsigoMesmo_Retorna403()
    {
        var (a, b) = await _factory.CriarDoisUsuariosLogadosAsync();
        (await PostAsync(a, $"{Raiz}/direct", new { userId = b.Id })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await PostAsync(a, $"{Raiz}/direct", new { userId = a.Id })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Abrir_OsDoisAoMesmoTempo_FicaUmaConversaSo()
    {
        var (a, b, _) = await AmigosAsync();
        var ids = await Task.WhenAll(Enumerable.Range(0, 6).Select(i => i % 2 == 0 ? AbrirAsync(a, b) : AbrirAsync(b, a)));
        ids.Distinct().ShouldHaveSingleItem();
    }

    [Fact]
    public async Task Conversa_QuemEstaDeFora_NaoLeNaoEscreveENaoRecebe()
    {
        var (a, b, c) = await AmigosAsync();
        var id = await AbrirAsync(a, b);
        await using var hubDeC = await ConexaoNoHub.AbrirAsync(_factory, c.AccessToken);
        await using var hubDeB = await ConexaoNoHub.AbrirAsync(_factory, b.AccessToken);

        var mensagem = await EscreverAsync(a, id, "  segredo\n🎲  ");

        (await hubDeB.EsperarAsync("ConversationMessage")).GetProperty("message").GetProperty("text").GetString().ShouldBe("segredo\n🎲");
        await hubDeC.NaoRecebeAsync("ConversationMessage");
        (await ConversasDeAsync(c)).ShouldBeEmpty();
        foreach (var resposta in new[]
        {
            await _factory.GetAsync(c, $"{Raiz}/{id}"),
            await _factory.GetAsync(c, Mensagens(id)),
            await PostAsync(c, Mensagens(id), new { texto = "oi" }),
            await PostAsync(c, $"{Raiz}/{id}/read", new { messageId = mensagem }),
            await _factory.DeleteAsync(c, $"{Mensagens(id)}/{mensagem}"),
            await _factory.DeleteAsync(c, $"{Raiz}/{id}/members/{a.Id}"),
        })
        {
            resposta.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        }

        await hubDeC.DigitarAsync(id);
        await hubDeB.NaoRecebeAsync("ConversationTyping");
    }

    [Fact]
    public async Task NaoLidas_ContamSoAsDoOutroEZeramAoLer()
    {
        var (a, b, _) = await AmigosAsync();
        var id = await AbrirAsync(a, b);
        (await ConversasDeAsync(b)).ShouldBeEmpty("a conversa vazia não aparece na lista");
        await EscreverAsync(a, id, "um");
        var ultima = await EscreverAsync(a, id, "dois");
        await using var hubDeA = await ConexaoNoHub.AbrirAsync(_factory, a.AccessToken);

        (await ConversasDeAsync(a))[0].GetProperty("unread").GetInt32().ShouldBe(0);
        var deB = (await ConversasDeAsync(b))[0];
        deB.GetProperty("unread").GetInt32().ShouldBe(2);
        deB.GetProperty("lastMessage").GetProperty("text").GetString().ShouldBe("dois");

        (await PostAsync(b, $"{Raiz}/{id}/read", new { messageId = ultima })).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await ConversasDeAsync(b))[0].GetProperty("unread").GetInt32().ShouldBe(0);
        (await hubDeA.EsperarAsync("ConversationRead")).GetProperty("userId").GetGuid().ShouldBe(b.Id);
    }

    [Fact]
    public async Task AmizadeDesfeita_HistoricoFicaMasNinguemEscreve()
    {
        var (a, b, _) = await AmigosAsync();
        var id = await AbrirAsync(a, b);
        await EscreverAsync(a, id, "oi");
        (await _factory.DeleteAsync(a, ClienteDaTaberna.Amigo(b.Id))).EnsureSuccessStatusCode();

        (await PostAsync(b, Mensagens(id), new { texto = "oi?" })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await MensagensDeAsync(b, id)).ShouldHaveSingleItem();
        (await ConversasDeAsync(b))[0].GetProperty("canSend").GetBoolean().ShouldBeFalse();
    }

    [Fact]
    public async Task Apagar_SoOAutor_ETiraOTextoDoBanco()
    {
        var (a, b, _) = await AmigosAsync();
        var id = await AbrirAsync(a, b);
        var mensagem = await EscreverAsync(a, id, "ops");

        (await _factory.DeleteAsync(b, $"{Mensagens(id)}/{mensagem}")).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await _factory.DeleteAsync(a, $"{Mensagens(id)}/{mensagem}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        var vista = (await MensagensDeAsync(b, id)).ShouldHaveSingleItem();
        vista.GetProperty("isDeleted").GetBoolean().ShouldBeTrue();
        await using var db = postgres.CriarDbContext();
        (await db.MensagensDasConversas.SingleAsync(m => m.Id == mensagem)).Texto.ShouldBeEmpty();
        (await ConversasDeAsync(b))[0].GetProperty("unread").GetInt32().ShouldBe(0);
    }

    [Fact]
    public async Task Enviar_VaziaLongaOuRapidoDemais_ERecusada()
    {
        var (a, b, _) = await AmigosAsync();
        var id = await AbrirAsync(a, b);
        (await PostAsync(a, Mensagens(id), new { texto = " \0 " })).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await PostAsync(a, Mensagens(id), new { texto = new string('a', 2001) })).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        for (var i = 0; i < ConversaService.MaximoNaJanela; i++)
        {
            await EscreverAsync(a, id, $"{i}");
        }

        (await PostAsync(a, Mensagens(id), new { texto = "mais uma" })).StatusCode.ShouldBe(HttpStatusCode.TooManyRequests);
    }

    private async Task<string> SubirFotoAsync(UsuarioLogado quem) =>
        (await LerAsync(await PostAsync(quem, "/api/uploads/sign", new { type = "message", contentType = "image/webp" })))
        .GetProperty("path").GetString()!;

    private static object ComFoto(string path, string? text = null) => new { text, image = new { path, width = 800, height = 600 } };

    [Fact]
    public async Task Foto_ChegaParaOOutro_EApagarTiraDoStorage()
    {
        var (a, b, _) = await AmigosAsync();
        var id = await AbrirAsync(a, b);
        var path = await SubirFotoAsync(a);
        path.ShouldStartWith($"messages/{a.Id}/");

        var enviada = await LerAsync(await PostAsync(a, Mensagens(id), ComFoto(path)), HttpStatusCode.Created);

        var foto = (await MensagensDeAsync(b, id)).ShouldHaveSingleItem().GetProperty("image");
        foto.GetProperty("url").GetString().ShouldBe(_factory.Storage.ObterUrlPublica(path));
        foto.GetProperty("width").GetInt32().ShouldBe(800);
        foto.GetProperty("height").GetInt32().ShouldBe(600);
        (await ConversasDeAsync(b))[0].GetProperty("lastMessage").GetProperty("image").ValueKind.ShouldBe(JsonValueKind.Object);

        // O mesmo envio repetido usa a mesma foto: ela só sai com a última mensagem.
        var repetida = await LerAsync(await PostAsync(a, Mensagens(id), ComFoto(path, "legenda")), HttpStatusCode.Created);
        await _factory.DeleteAsync(a, $"{Mensagens(id)}/{enviada.GetProperty("id").GetGuid()}");
        _factory.Storage.Apagados.ShouldNotContain(path);
        await _factory.DeleteAsync(a, $"{Mensagens(id)}/{repetida.GetProperty("id").GetGuid()}");
        _factory.Storage.Apagados.ShouldContain(path);
        (await MensagensDeAsync(b, id)).ShouldAllBe(m => m.GetProperty("image").ValueKind == JsonValueKind.Null);
    }

    [Fact]
    public async Task Foto_DeOutraPessoaDeForaOuSemTamanho_ERecusada()
    {
        var (a, b, _) = await AmigosAsync();
        var id = await AbrirAsync(a, b);
        var path = await SubirFotoAsync(a);
        foreach (var corpo in new[]
        {
            ComFoto(await SubirFotoAsync(b)),
            ComFoto(path.Replace("messages/", "avatars/", StringComparison.Ordinal)),
            ComFoto($"messages/{a.Id}/../x.webp"),
            ComFoto("https://exemplo.invalid/foto.webp"),
            new { text = "oi", image = new { path = (string?)null, width = 800, height = 600 } },
            new { text = "oi", image = new { path, width = 0, height = 600 } },
        })
        {
            (await PostAsync(a, Mensagens(id), corpo)).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        }
    }

    [Fact]
    public async Task Foto_SaiDoStorageComOGrupoAContaEALimpeza()
    {
        var (a, b, c) = await AmigosAsync();
        var direta = await AbrirAsync(a, b);
        var ficaGrupo = await GrupoAsync(a, b, c);
        var somem = new List<string>();
        async Task<string> MandarAsync(UsuarioLogado quem, Guid conversa)
        {
            var path = await SubirFotoAsync(quem);
            (await PostAsync(quem, Mensagens(conversa), ComFoto(path))).StatusCode.ShouldBe(HttpStatusCode.Created);
            return path;
        }

        // O dono exclui o grupo.
        var excluido = await GrupoAsync(a, b);
        somem.Add(await MandarAsync(b, excluido));
        (await _factory.DeleteAsync(a, $"{Raiz}/{excluido}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        _factory.Storage.Apagados.ShouldBe(somem);

        // O último sai do grupo.
        var vazio = await GrupoAsync(a, b);
        somem.Add(await MandarAsync(b, vazio));
        await _factory.DeleteAsync(b, $"{Raiz}/{vazio}/members/{b.Id}");
        _factory.Storage.Apagados.Count.ShouldBe(1);
        await _factory.DeleteAsync(a, $"{Raiz}/{vazio}/members/{a.Id}");
        _factory.Storage.Apagados.ShouldBe(somem);

        // A limpeza de um ano.
        var velha = await MandarAsync(b, ficaGrupo);
        somem.Add(velha);
        await using var db = postgres.CriarDbContext();
        await db.MensagensDasConversas.Where(m => m.Foto!.Path == velha)
            .ExecuteUpdateAsync(s => s.SetProperty(m => m.CreatedAt, DateTimeOffset.UtcNow.AddDays(-367)));
        using (var escopo = _factory.Services.CreateScope())
        {
            await escopo.ServiceProvider.GetRequiredService<LimpezaDeMensagens>().ExecutarAsync(CancellationToken.None);
        }

        _factory.Storage.Apagados.ShouldBe(somem);

        // A conta: as fotos dela e as das conversas de dois; a de B no grupo fica.
        var deB = await MandarAsync(b, ficaGrupo);
        somem.AddRange([await MandarAsync(a, ficaGrupo), await MandarAsync(b, direta)]);
        using var cliente = _factory.CriarClienteAutenticado(a.AccessToken);
        using var pedido = new HttpRequestMessage(HttpMethod.Delete, "/api/me")
        {
            Content = new StringContent($$"""{"password":"{{a.Dados.Senha}}"}""", System.Text.Encoding.UTF8, "application/json"),
        };
        (await cliente.SendAsync(pedido)).IsSuccessStatusCode.ShouldBeTrue();
        _factory.Storage.Apagados.ShouldBe(somem, ignoreOrder: true);
        _factory.Storage.Apagados.ShouldNotContain(deB);
    }

    [Fact]
    public async Task Mensagens_PaginamDasMaisNovasSemRepetir()
    {
        var (a, b, _) = await AmigosAsync();
        var id = await AbrirAsync(a, b);
        for (var i = 1; i <= 5; i++)
        {
            await EscreverAsync(a, id, $"{i}");
        }

        List<string> vistas = [];
        string? cursor = null;
        do
        {
            var pagina = await LerAsync(await _factory.GetAsync(b, $"{Mensagens(id)}?limit=2{(cursor is null ? "" : $"&cursor={cursor}")}"));
            vistas.AddRange(pagina.GetProperty("items").EnumerateArray().Select(m => m.GetProperty("text").GetString()!));
            cursor = pagina.GetProperty("nextCursor").GetString();
        }
        while (cursor is not null);

        vistas.ShouldBe(["5", "4", "3", "2", "1"]);
    }

    [Fact]
    public async Task Grupo_SoComAmigos_ESoODonoAdministra()
    {
        var (a, b, c) = await AmigosAsync();
        // B e C não são amigos entre si.
        (await PostAsync(b, $"{Raiz}/groups", new { nome = "X", userIds = new[] { c.Id } })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);

        var id = await GrupoAsync(a, b);
        var deB = (await ConversasDeAsync(b)).ShouldHaveSingleItem();
        deB.GetProperty("name").GetString().ShouldBe("Mesa de sexta");
        deB.GetProperty("isNew").GetBoolean().ShouldBeTrue();

        (await PostAsync(b, $"{Raiz}/{id}/members", new { userIds = new[] { c.Id } })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await _factory.DeleteAsync(b, $"{Raiz}/{id}/members/{a.Id}")).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await _factory.DeleteAsync(b, $"{Raiz}/{id}")).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        using var clienteDeB = _factory.CriarClienteAutenticado(b.AccessToken);
        (await clienteDeB.PutAsJsonAsync($"{Raiz}/{id}", new { nome = "Meu" })).StatusCode.ShouldBe(HttpStatusCode.Forbidden);

        using var clienteDeA = _factory.CriarClienteAutenticado(a.AccessToken);
        (await LerAsync(await clienteDeA.PutAsJsonAsync($"{Raiz}/{id}", new { nome = "Sábado" }))).GetProperty("name").GetString().ShouldBe("Sábado");
        (await _factory.DeleteAsync(a, $"{Raiz}/{id}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await ConversasDeAsync(b)).ShouldBeEmpty();
    }

    [Fact]
    public async Task Grupo_QuemEntraDepoisNaoVeOPassado_EQuemETiradoPerdeOAcesso()
    {
        var (a, b, c) = await AmigosAsync();
        var id = await GrupoAsync(a, b);
        await EscreverAsync(a, id, "antes");
        (await PostAsync(a, $"{Raiz}/{id}/members", new { userIds = new[] { c.Id } })).StatusCode.ShouldBe(HttpStatusCode.OK);
        await EscreverAsync(b, id, "depois");

        (await MensagensDeAsync(c, id)).Where(m => m.GetProperty("type").GetString() == "text")
            .Select(m => m.GetProperty("text").GetString()).ShouldBe(["depois"]);
        (await ConversasDeAsync(c))[0].GetProperty("unread").GetInt32().ShouldBe(1);

        await using var hubDeC = await ConexaoNoHub.AbrirAsync(_factory, c.AccessToken);
        (await _factory.DeleteAsync(a, $"{Raiz}/{id}/members/{c.Id}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await hubDeC.EsperarAsync("ConversationChanged")).GetProperty("action").GetString().ShouldBe("deleted");
        await EscreverAsync(a, id, "sem C");
        await hubDeC.NaoRecebeAsync("ConversationMessage");
        (await _factory.GetAsync(c, Mensagens(id))).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Grupo_DonoSai_PassaAdiante_EOUltimoApaga()
    {
        var (a, b, _) = await AmigosAsync();
        var id = await GrupoAsync(a, b);
        (await _factory.DeleteAsync(a, $"{Raiz}/{id}/members/{a.Id}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await ConversasDeAsync(b))[0].GetProperty("ownerId").GetGuid().ShouldBe(b.Id);
        (await _factory.DeleteAsync(b, $"{Raiz}/{id}/members/{b.Id}")).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        await using var db = postgres.CriarDbContext();
        (await db.Conversas.AnyAsync(c => c.Id == id)).ShouldBeFalse();
    }

    [Fact]
    public async Task ExcluirAConta_ApagaAsDeDoisEPassaOsGrupos()
    {
        var (a, b, c) = await AmigosAsync();
        var direta = await AbrirAsync(a, b);
        await EscreverAsync(b, direta, "oi");
        var grupo = await GrupoAsync(a, b, c);
        await EscreverAsync(a, grupo, "tchau");

        using var cliente = _factory.CriarClienteAutenticado(a.AccessToken);
        using var pedido = new HttpRequestMessage(HttpMethod.Delete, "/api/me")
        {
            Content = new StringContent($$"""{"password":"{{a.Dados.Senha}}"}""", System.Text.Encoding.UTF8, "application/json"),
        };
        (await cliente.SendAsync(pedido)).IsSuccessStatusCode.ShouldBeTrue();

        var restou = (await ConversasDeAsync(b)).ShouldHaveSingleItem();
        restou.GetProperty("id").GetGuid().ShouldBe(grupo);
        restou.GetProperty("ownerId").GetGuid().ShouldBeOneOf(b.Id, c.Id);
        restou.GetProperty("members").GetArrayLength().ShouldBe(2);
        await using var db = postgres.CriarDbContext();
        (await db.Conversas.AnyAsync(x => x.Id == direta)).ShouldBeFalse();
    }

    [Fact]
    public async Task Limpeza_ApagaSoAsDeMaisDeUmAno()
    {
        var (a, b, _) = await AmigosAsync();
        var id = await AbrirAsync(a, b);
        var velha = await EscreverAsync(a, id, "velha");
        var nova = await EscreverAsync(a, id, "nova");
        await using var db = postgres.CriarDbContext();
        await db.MensagensDasConversas.Where(m => m.Id == velha)
            .ExecuteUpdateAsync(s => s.SetProperty(m => m.CreatedAt, DateTimeOffset.UtcNow.AddDays(-367)));
        await db.MensagensDasConversas.Where(m => m.Id == nova)
            .ExecuteUpdateAsync(s => s.SetProperty(m => m.CreatedAt, DateTimeOffset.UtcNow.AddDays(-360)));

        using var escopo = _factory.Services.CreateScope();
        await escopo.ServiceProvider.GetRequiredService<LimpezaDeMensagens>().ExecutarAsync(CancellationToken.None);

        (await db.MensagensDasConversas.Where(m => m.ConversaId == id).Select(m => m.Id).ToListAsync()).ShouldBe([nova]);
    }
}
