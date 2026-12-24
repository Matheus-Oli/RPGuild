using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Conversas;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Notificacoes;
using RPGuild.IntegrationTests.Campanhas;
using RPGuild.IntegrationTests.Campanhas.Convites;
using RPGuild.IntegrationTests.Infra;
using RPGuild.IntegrationTests.Taberna;

namespace RPGuild.IntegrationTests.Conversas;

[Collection(IntegrationCollection.Name)]
public sealed class AvisosDeMensagemTests : IDisposable
{
    private const string Raiz = "/api/conversations";

    // Chaves de exemplo da RFC 8291.
    private const string P256dh = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private const string Auth = "BTBZMqHH6r4Tts7J_aSIgg";

    private readonly PushFalso _push = new();
    private readonly RPGuildApiFactory _factory;

    public AvisosDeMensagemTests(PostgresFixture postgres) => _factory = new(postgres, configurarServicos: services =>
    {
        services.RemoveAll<IEnvioDePush>();
        services.AddSingleton<IEnvioDePush>(_push);
    });

    public void Dispose() => _factory.Dispose();

    private async Task<JsonElement> ChamarAsync(UsuarioLogado quem, HttpMethod metodo, string url, object corpo)
    {
        using var cliente = _factory.CriarClienteAutenticado(quem.AccessToken);
        using var request = new HttpRequestMessage(metodo, url) { Content = JsonContent.Create(corpo) };
        using var resposta = await cliente.SendAsync(request);
        resposta.IsSuccessStatusCode.ShouldBeTrue($"{metodo} {url}: {resposta.StatusCode}");
        return resposta.StatusCode == HttpStatusCode.NoContent ? default : await resposta.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<Guid> EscreverAsync(UsuarioLogado quem, Guid conversa, string text) =>
        (await ChamarAsync(quem, HttpMethod.Post, $"{Raiz}/{conversa}/messages", new { text })).GetProperty("id").GetGuid();

    // O que a fila faz depois da espera.
    private async Task AvisarAsync(Guid conversa, Guid mensagem)
    {
        await using var escopo = _factory.Services.CreateAsyncScope();
        await escopo.ServiceProvider.GetRequiredService<AvisosDeMensagem>().AvisarAsync(conversa, mensagem, CancellationToken.None);
    }

    private Task LigarAsync(UsuarioLogado quem, string aparelho) =>
        ChamarAsync(quem, HttpMethod.Put, "/api/push/subscription", new { endpoint = Endereco(aparelho), p256dh = P256dh, auth = Auth });

    private static string Endereco(string aparelho) => $"https://fcm.googleapis.com/fcm/send/{aparelho}";

    private async Task<List<JsonElement>> SininhoAsync(UsuarioLogado quem, string tipo = "conversation_message")
    {
        var resposta = await _factory.GetAsync(quem, "/api/notifications?unread=true");
        var pagina = await resposta.Content.ReadFromJsonAsync<JsonElement>();
        return [.. pagina.GetProperty("items").EnumerateArray().Where(n => n.GetProperty("type").GetString() == tipo)];
    }

    private async Task<(UsuarioLogado A, UsuarioLogado B, UsuarioLogado C, Guid Grupo)> GrupoAsync()
    {
        var u = await _factory.CriarUsuariosLogadosAsync(3);
        await _factory.TornarAmigosAsync(u[0], u[1]);
        await _factory.TornarAmigosAsync(u[0], u[2]);
        var grupo = await ChamarAsync(u[0], HttpMethod.Post, $"{Raiz}/groups", new { name = "Mesa de sexta", userIds = new[] { u[1].Id, u[2].Id } });
        return (u[0], u[1], u[2], grupo.GetProperty("id").GetGuid());
    }

    [Fact]
    public async Task Avisar_QuemNaoLeu_RecebeUmAvisoPorConversaEQuemLeuNenhum()
    {
        var (a, b, c, grupo) = await GrupoAsync();
        await LigarAsync(b, "b1");
        await LigarAsync(b, "b2");
        await LigarAsync(c, "c1");
        await LigarAsync(a, "a1");

        var primeira = await EscreverAsync(a, grupo, "um");
        var segunda = await EscreverAsync(a, grupo, new string('x', 139) + "🎲 fim");
        await ChamarAsync(c, HttpMethod.Post, $"{Raiz}/{grupo}/read", new { messageId = segunda });
        await AvisarAsync(grupo, primeira);
        _push.Enviados.ShouldBeEmpty("a segunda já chegou, e só a última avisa");
        await AvisarAsync(grupo, segunda);
        var terceira = await EscreverAsync(a, grupo, "três");
        await ChamarAsync(c, HttpMethod.Post, $"{Raiz}/{grupo}/read", new { messageId = terceira });
        await AvisarAsync(grupo, terceira);

        var dados = (await SininhoAsync(b)).ShouldHaveSingleItem().GetProperty("data");
        dados.GetProperty("conversationId").GetGuid().ShouldBe(grupo);
        dados.GetProperty("groupName").GetString().ShouldBe("Mesa de sexta");
        dados.GetProperty("nick").GetString().ShouldNotBeNullOrEmpty();
        (await SininhoAsync(c)).ShouldBeEmpty();
        (await SininhoAsync(a)).ShouldBeEmpty();

        _push.Enviados.Count.ShouldBe(2);
        _push.Enviados.ShouldAllBe(e => e.Para.Order().SequenceEqual(new[] { Endereco("b1"), Endereco("b2") }));
        _push.Enviados[0].Aviso.Texto.ShouldBe(new string('x', 139) + "…");
        _push.Enviados[0].Aviso.Titulo.ShouldEndWith(" em Mesa de sexta");
        _push.Enviados[1].Aviso.Rota.ShouldBe($"/mensagens/{grupo}");
    }

    [Fact]
    public async Task Ler_ESairDoGrupo_TiramOAvisoDoSininho()
    {
        var (a, b, c, grupo) = await GrupoAsync();
        var mensagem = await EscreverAsync(a, grupo, "oi");
        await AvisarAsync(grupo, mensagem);
        (await SininhoAsync(b)).ShouldHaveSingleItem();
        (await SininhoAsync(c)).ShouldHaveSingleItem();
        await using var hubDeB = await ConexaoNoHub.AbrirAsync(_factory, b.AccessToken);

        await ChamarAsync(b, HttpMethod.Post, $"{Raiz}/{grupo}/read", new { messageId = mensagem });
        await _factory.DeleteAsync(c, $"{Raiz}/{grupo}/members/{c.Id}");

        await hubDeB.EsperarAsync("NotificationRead");
        (await SininhoAsync(b)).ShouldBeEmpty();
        (await SininhoAsync(c)).ShouldBeEmpty();
    }

    [Fact]
    public async Task Silenciada_SoAMencaoAvisa_ESomeAoLer()
    {
        var (a, b, c, grupo) = await GrupoAsync();
        await LigarAsync(b, "b1");
        await ChamarAsync(b, HttpMethod.Put, $"{Raiz}/{grupo}/mute", new { muted = true });
        await AvisarAsync(grupo, await EscreverAsync(a, grupo, "oi"));
        (await SininhoAsync(b)).ShouldBeEmpty();
        (await SininhoAsync(c)).ShouldHaveSingleItem();
        _push.Enviados.ShouldBeEmpty();

        // A menção avisa mesmo quando já veio outra mensagem depois dela.
        var comMencao = await EscreverAsync(a, grupo, $"vem, @{b.Dados.Nick.ToUpperInvariant()}! contato@{c.Dados.Nick}");
        await EscreverAsync(a, grupo, "é hoje");
        await AvisarAsync(grupo, comMencao);

        (await SininhoAsync(b, "conversation_mention")).ShouldHaveSingleItem();
        (await SininhoAsync(c, "conversation_mention")).ShouldBeEmpty("o e-mail não é uma menção");
        _push.Enviados.ShouldHaveSingleItem().Aviso.Titulo.ShouldEndWith(" mencionou você em Mesa de sexta");
        var naLista = await _factory.GetAsync(b, $"{Raiz}/{grupo}");
        (await naLista.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("isMentioned").GetBoolean().ShouldBeTrue();

        await ChamarAsync(b, HttpMethod.Post, $"{Raiz}/{grupo}/read", new { });
        (await SininhoAsync(b, "conversation_mention")).ShouldBeEmpty();
    }

    [Fact]
    public async Task Avisar_ComApelido_CadaUmVeOSeu()
    {
        var (a, b, c, grupo) = await GrupoAsync();
        await LigarAsync(b, "b1");
        await LigarAsync(c, "c1");
        await ChamarAsync(b, HttpMethod.Put, $"/api/friends/{a.Id}/alias", new { alias = "Chefe" });

        await AvisarAsync(grupo, await EscreverAsync(a, grupo, "oi"));

        (await SininhoAsync(b)).ShouldHaveSingleItem().GetProperty("data").GetProperty("name").GetString().ShouldBe("Chefe");
        (await SininhoAsync(c)).ShouldHaveSingleItem().GetProperty("data").GetProperty("name").GetString().ShouldBe(a.Dados.Nome);
        _push.Enviados.Select(e => e.Aviso.Titulo).ShouldBe(["Chefe em Mesa de sexta", $"{a.Dados.Nome} em Mesa de sexta"], ignoreOrder: true);
    }

    [Fact]
    public async Task Avisar_MensagemApagada_NaoAvisa()
    {
        var (a, b, _, grupo) = await GrupoAsync();
        var mensagem = await EscreverAsync(a, grupo, "ops");
        await _factory.DeleteAsync(a, $"{Raiz}/{grupo}/messages/{mensagem}");
        await AvisarAsync(grupo, mensagem);
        (await SininhoAsync(b)).ShouldBeEmpty();
    }

    [Fact]
    public async Task Avisar_FotoSemTexto_DizQueEUmaFoto()
    {
        var (a, b, _, grupo) = await GrupoAsync();
        await LigarAsync(b, "b1");
        var foto = await ChamarAsync(a, HttpMethod.Post, "/api/uploads/sign", new { type = "message", contentType = "image/webp" });
        var mensagem = await ChamarAsync(
            a, HttpMethod.Post, $"{Raiz}/{grupo}/messages", new { image = new { path = foto.GetProperty("path").GetString(), width = 800, height = 600 } });
        await AvisarAsync(grupo, mensagem.GetProperty("id").GetGuid());
        _push.Enviados.ShouldHaveSingleItem().Aviso.Texto.ShouldBe("Mandou uma foto");
    }

    [Fact]
    public async Task ChatDaCampanha_DizONomeDela_EDesligadoNaoAvisaETiraOAviso()
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(1);
        var jogador = amigos[0];
        var campanha = await _factory.CriarCampanhaAsync(mestre, "A Mina Perdida");
        var convite = (await _factory.ConvidarComSucessoAsync(mestre, campanha.Id, jogador)).ShouldHaveSingleItem();
        (await _factory.AceitarAsync(jogador, convite.Id)).IsSuccessStatusCode.ShouldBeTrue();
        var chat = (await (await _factory.GetAsync(mestre, $"{Raiz}/campaigns/{campanha.Id}")).Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id").GetGuid();
        await LigarAsync(jogador, "j1");

        await AvisarAsync(chat, await EscreverAsync(mestre, chat, "sexta às 20h"));

        (await SininhoAsync(jogador)).ShouldHaveSingleItem().GetProperty("data").GetProperty("groupName").GetString().ShouldBe("A Mina Perdida");
        _push.Enviados.ShouldHaveSingleItem().Aviso.Titulo.ShouldEndWith(" em A Mina Perdida");

        // Escrita antes de o mestre desligar, avisada depois.
        var ultima = await EscreverAsync(mestre, chat, "ou sábado");
        await ChamarAsync(mestre, HttpMethod.Put, $"/api/campaigns/{campanha.Id}/rule-options", new
        {
            allowRolledAbilities = false,
            allowRolledHp = false,
            optionalRules = new[] { "chatOff" },
        });
        (await SininhoAsync(jogador)).ShouldBeEmpty();
        await AvisarAsync(chat, ultima);
        (await SininhoAsync(jogador)).ShouldBeEmpty();
        _push.Enviados.Count.ShouldBe(1);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task ChatDaCampanha_RemovidoOuCampanhaExcluida_TiraOAviso(bool excluir)
    {
        var (mestre, amigos) = await _factory.CriarMestreComAmigosAsync(1);
        var jogador = amigos[0];
        var campanha = await _factory.CriarCampanhaAsync(mestre, "Curta");
        var convite = (await _factory.ConvidarComSucessoAsync(mestre, campanha.Id, jogador)).ShouldHaveSingleItem();
        (await _factory.AceitarAsync(jogador, convite.Id)).IsSuccessStatusCode.ShouldBeTrue();
        var chat = (await (await _factory.GetAsync(mestre, $"{Raiz}/campaigns/{campanha.Id}")).Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id").GetGuid();
        await AvisarAsync(chat, await EscreverAsync(mestre, chat, "oi"));
        (await SininhoAsync(jogador)).ShouldHaveSingleItem();

        if (excluir)
        {
            (await _factory.ExcluirAsync(mestre, campanha.Id, "Curta", ConfirmacaoDeExclusao.Frase)).IsSuccessStatusCode.ShouldBeTrue();
        }
        else
        {
            await ChamarAsync(
                mestre, HttpMethod.Post, $"/api/campaigns/{campanha.Id}/members/{jogador.Id}/removal",
                new { characters = Array.Empty<object>(), documents = "delete" });
        }

        (await SininhoAsync(jogador)).ShouldBeEmpty();
    }

    [Fact]
    public async Task Aparelho_TrocaDePessoaDesligaEMorre()
    {
        var (a, b, c, grupo) = await GrupoAsync();
        await LigarAsync(b, "comum");
        await LigarAsync(b, "comum");
        await LigarAsync(c, "comum");
        await LigarAsync(b, "b1");
        await LigarAsync(b, "b2");
        // Só a própria pessoa desliga.
        await ChamarAsync(c, HttpMethod.Delete, "/api/push/subscription", new { endpoint = Endereco("b1") });
        await ChamarAsync(b, HttpMethod.Delete, "/api/push/subscription", new { endpoint = Endereco("b2") });

        await AvisarAsync(grupo, await EscreverAsync(a, grupo, "um"));
        _push.Enviados[0].Para.Order().ShouldBe([Endereco("b1"), Endereco("comum")]);

        _push.Mortos.Add(Endereco("comum"));
        await AvisarAsync(grupo, await EscreverAsync(a, grupo, "dois"));
        await AvisarAsync(grupo, await EscreverAsync(a, grupo, "três"));
        _push.Enviados[2].Para.ShouldBe([Endereco("b1")]);
    }

    [Fact]
    public async Task Aparelho_FicaComOsDezMaisNovos()
    {
        var (a, b, _, grupo) = await GrupoAsync();
        for (var i = 0; i < 11; i++)
        {
            await LigarAsync(b, $"n{i}");
        }

        await AvisarAsync(grupo, await EscreverAsync(a, grupo, "oi"));
        _push.Enviados[0].Para.Count.ShouldBe(PushService.MaximoPorPessoa);
        _push.Enviados[0].Para.ShouldNotContain(Endereco("n0"));
    }

    private sealed class PushFalso : IEnvioDePush
    {
        public string ChavePublica => P256dh;

        public List<(List<string> Para, AvisoNoAparelho Aviso)> Enviados { get; } = [];

        public HashSet<string> Mortos { get; } = [];

        public Task<IReadOnlyCollection<Guid>> EnviarAsync(
            IReadOnlyCollection<AssinaturaDePush> para, AvisoNoAparelho aviso, CancellationToken cancellationToken)
        {
            Enviados.Add(([.. para.Select(a => a.Endereco)], aviso));
            return Task.FromResult<IReadOnlyCollection<Guid>>([.. para.Where(a => Mortos.Contains(a.Endereco)).Select(a => a.Id)]);
        }
    }
}
