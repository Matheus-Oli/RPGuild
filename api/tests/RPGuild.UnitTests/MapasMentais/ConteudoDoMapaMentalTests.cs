using RPGuild.Application.MapasMentais;

namespace RPGuild.UnitTests.MapasMentais;

public class ConteudoDoMapaMentalTests
{
    private const string Raiz = ConteudoDoMapaMental.RaizId;

    [Fact]
    public void Mudar_ItensDiferentes_GuardaOsDois()
    {
        var mapa = Mapa(No("a"));

        mapa.Mudar([No("b")], [], []);
        mapa.Mudar([No("a") with { Texto = "novo" }], [], []);

        Ids(mapa).ShouldBe(["a", "b", Raiz]);
        mapa.Nos.Single(n => n.Id == "a").Texto.ShouldBe("novo");
    }

    [Fact]
    public void Mudar_LigacaoSemUmaDasPontas_NaoEntra()
    {
        var mapa = Mapa(No("a"));

        var (_, ligacoes, apagados) = mapa.Mudar([], [new("l", "a", "sumiu", "")], []);

        ligacoes.ShouldBeEmpty();
        apagados.ShouldBe(["l"]);
    }

    [Fact]
    public void Mudar_ApagandoUmNo_ApagaSoEleEAsLigacoesDele()
    {
        var mapa = Mapa(No("a"), No("b"), No("c"));
        mapa.Mudar([], [new("l", "a", "b", ""), new("m", "b", "c", "")], []);

        var (_, _, apagados) = mapa.Mudar([], [], ["a"]);

        Ids(mapa).ShouldBe(["b", "c", Raiz]);
        mapa.Ligacoes.Single().Id.ShouldBe("m");
        apagados.Order().ShouldBe(["a", "l"]);
    }

    [Fact]
    public void ParaJson_ELer_DaoOMesmoConteudo()
    {
        var mapa = Mapa(
            No("a") with { Cor = "vinho", Texto = "Ação", Largura = 200, Altura = 90.5 },
            No("b") with { Tipo = TiposDeNo.Desenho, Texto = "", Largura = 40, Altura = 20, Tamanho = 2, Pontos = "0 0 40 20.5" },
            No("c") with { Tipo = TiposDeNo.Forma, Forma = "losango" });
        mapa.Mudar([], [new("l", "a", Raiz, "leva a", true), new("m", "a", "c", "", SemSeta: true, Cor: "azul")], []);

        var lido = ConteudoDoMapaMental.Ler(mapa.ParaJson());

        lido.Nos.ShouldBe(mapa.Nos, ignoreOrder: true);
        lido.Ligacoes.ShouldBe(mapa.Ligacoes, ignoreOrder: true);
    }

    [Fact]
    public void Ler_MapaAntigoEmArvore_ViraQuadroSemPerderNada()
    {
        const string antigo = """
            {"nodes":[
              {"id":"root","order":0,"text":"Mapa"},
              {"id":"d1","parentId":"root","order":1,"text":"Culto","side":1,"color":"vinho","note":"segredo","link":"https://exemplo.com/"},
              {"id":"d2","parentId":"root","order":2,"text":"Porto","side":1},
              {"id":"e1","parentId":"root","order":3,"text":"Aliados","side":0},
              {"id":"n1","parentId":"d1","order":1,"text":"Líder","image":{"url":"u","width":300,"height":200}},
              {"id":"n2","parentId":"d1","order":2,"text":"Templo"}],
             "links":[{"id":"l","from":"n1","to":"d2","label":"mora em","bidirectional":true,"delta1":{"x":0,"y":-70}}]}
            """;

        var mapa = ConteudoDoMapaMental.Ler(antigo);

        var nos = mapa.Nos.ToDictionary(n => n.Id);
        Ids(mapa).ShouldBe(["d1", "d2", "e1", "n1", "n2", Raiz]);
        (nos["d1"].Cor, nos["d1"].Nota, nos["d1"].Link).ShouldBe(("vinho", "segredo", "https://exemplo.com/"));
        nos["n1"].Imagem.ShouldBe(new ImagemDoMapaMental("u", 300, 200));

        // Cada "filho de" virou uma linha sem seta, e a ligação que já havia continua com as setas.
        mapa.Ligacoes.Where(l => l.SemSeta).Select(l => (l.De, l.Para)).ShouldBe(
            [(Raiz, "d1"), (Raiz, "d2"), (Raiz, "e1"), ("d1", "n1"), ("d1", "n2")], ignoreOrder: true);
        mapa.Ligacoes.Single(l => l.Id == "l").ShouldBe(new LigacaoDoMapaMental("l", "n1", "d2", "mora em", true));

        // Os dois lados, os filhos mais longe que o pai, e ninguém por cima de ninguém.
        nos["e1"].X.ShouldBeLessThan(nos[Raiz].X);
        nos["d1"].X.ShouldBeGreaterThan(nos[Raiz].X);
        nos["n1"].X.ShouldBeGreaterThan(nos["d1"].X + nos["d1"].Largura!.Value);
        (nos["n2"].Y - nos["n1"].Y).ShouldBeGreaterThan(140);
        nos["d2"].Y.ShouldBeGreaterThan(nos["n2"].Y);
        mapa.PrimeirosTextos().Take(3).ShouldBe(["Culto", "Porto", "Aliados"], ignoreOrder: true);

        // Ler de novo dá o mesmo resultado, e o convertido passa na validação de uma edição.
        ConteudoDoMapaMental.Ler(antigo).Nos.ShouldBe(mapa.Nos);
        ConteudoDoMapaMental.Ler(mapa.ParaJson()).Nos.ShouldBe(mapa.Nos);
        Valida(new MudarMapaMentalRequest([.. mapa.Nos], [.. mapa.Ligacoes], null)).ShouldBeTrue();
    }

    [Fact]
    public void Validador_RecusaItensInvalidos()
    {
        var desenho = No("a") with { Tipo = TiposDeNo.Desenho, Largura = 10, Altura = 10, Pontos = "0 0 10 10" };

        Valida(No("a") with { Texto = "" }).ShouldBeTrue();
        Valida(No("a") with { Tipo = TiposDeNo.Forma, Forma = "circulo" }).ShouldBeTrue();
        Valida(desenho).ShouldBeTrue();
        Valida(No("a") with { Tipo = TiposDeNo.Comentario, Texto = "" }).ShouldBeTrue();

        Valida(No("<b>")).ShouldBeFalse();
        Valida(No("a") with { Cor = "url(javascript:x)" }).ShouldBeFalse();
        Valida(No("a") with { Tipo = "video" }).ShouldBeFalse();
        Valida(No("a") with { Tipo = null! }).ShouldBeFalse();
        Valida(No("a") with { Tipo = TiposDeNo.Forma }).ShouldBeFalse();
        Valida(No("a") with { X = double.NaN }).ShouldBeFalse();
        Valida(No("a") with { Largura = -1 }).ShouldBeFalse();
        Valida(No("a") with { Pontos = "0 0 1 1" }).ShouldBeFalse();
        Valida(desenho with { Pontos = "0 0 1" }).ShouldBeFalse();
        Valida(desenho with { Pontos = "M0 0<script>" }).ShouldBeFalse();
        Valida(desenho with { Largura = null }).ShouldBeFalse();
    }

    [Fact]
    public void VoltarPara_DeixaComoAVersaoEDizOQueMudou()
    {
        var versao = Mapa(No("a") with { Nota = "segredo" }, No("b"));
        var mapa = ConteudoDoMapaMental.Ler(versao.ParaJson());
        mapa.Mudar([No("b") with { X = 50 }, No("c")], [new("l", "b", "c", "")], ["a"]);

        var (_, _, apagados) = mapa.VoltarPara(versao);

        mapa.Nos.ShouldBe(versao.Nos, ignoreOrder: true);
        mapa.Ligacoes.ShouldBeEmpty();
        apagados.ShouldBe(["c", "l"], ignoreOrder: true);
    }

    [Theory]
    [InlineData("https://www.exemplo.com/a?b=c", true)]
    [InlineData("/campanhas/0193a7a0-0000-7000-8000-000000000000/fichas/0193a7a0-0000-7000-8000-000000000001", true)]
    [InlineData("javascript:alert(1)", false)]
    [InlineData("data:text/html,x", false)]
    [InlineData("//exemplo.com", false)]
    [InlineData("/configuracoes", false)]
    public void Validador_SoAceitaLinkSeguro(string link, bool serve)
    {
        Valida(No("a") with { Link = link }).ShouldBe(serve);
    }

    private static NoDoMapaMental No(string id) => new(id, TiposDeNo.Card, 0, 0, 1, id);

    private static bool Valida(NoDoMapaMental no) => Valida(new MudarMapaMentalRequest([no], null, null));

    private static bool Valida(MudarMapaMentalRequest request) => new MudarMapaMentalRequestValidator().Validate(request).IsValid;

    private static ConteudoDoMapaMental Mapa(params NoDoMapaMental[] nos)
    {
        var mapa = ConteudoDoMapaMental.Novo("Mapa");
        mapa.Mudar(nos, [], []);
        return mapa;
    }

    private static IEnumerable<string> Ids(ConteudoDoMapaMental mapa) => mapa.Nos.Select(n => n.Id).Order(StringComparer.Ordinal);
}
