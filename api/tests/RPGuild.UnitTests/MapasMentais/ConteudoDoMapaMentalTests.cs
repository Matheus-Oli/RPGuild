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
    public void Mudar_ApagandoUmNo_ApagaORamoEAsLigacoes()
    {
        var mapa = Mapa(No("a"), No("b", "a"), No("c", "b"), No("d"));
        mapa.Mudar([], [new("l", "c", "d", "")], []);

        var (_, _, apagados) = mapa.Mudar([], [], ["a"]);

        Ids(mapa).ShouldBe(["d", Raiz]);
        mapa.Ligacoes.ShouldBeEmpty();
        apagados.Order().ShouldBe(["a", "b", "c", "l"]);
    }

    [Fact]
    public void Mudar_NoCujoPaiOutraPessoaApagou_NaoEntraEAvisa()
    {
        var mapa = Mapa(No("a"));
        mapa.Mudar([], [], ["a"]);

        var (nos, _, apagados) = mapa.Mudar([No("b", "a")], [], []);

        nos.ShouldBeEmpty();
        apagados.ShouldBe(["b"]);
        Ids(mapa).ShouldBe([Raiz]);
    }

    [Fact]
    public void Mudar_MovendoParaUmPaiQueOutraPessoaApagou_FicaOndeEstava()
    {
        var mapa = Mapa(No("a"), No("b"));
        mapa.Mudar([], [], ["a"]);

        var (nos, _, apagados) = mapa.Mudar([No("b", "a")], [], []);

        nos.Single().PaiId.ShouldBe(Raiz);
        apagados.ShouldBeEmpty();
    }

    [Fact]
    public void Mudar_TirandoOFilhoDoRamoApagado_GuardaOFilho()
    {
        var mapa = Mapa(No("a"), No("b", "a"));

        mapa.Mudar([No("b")], [], ["a"]);

        Ids(mapa).ShouldBe(["b", Raiz]);
    }

    [Fact]
    public void Mudar_QueFechariaUmCiclo_VoltaParaOPaiDeAntesSemPerderNada()
    {
        var mapa = Mapa(No("a"), No("b"));
        mapa.Mudar([No("a", "b")], [], []);

        var (nos, _, apagados) = mapa.Mudar([No("b", "a") with { Texto = "novo" }], [], []);

        Ids(mapa).ShouldBe(["a", "b", Raiz]);
        nos.Single().PaiId.ShouldBe(Raiz);
        nos.Single().Texto.ShouldBe("novo");
        apagados.ShouldBeEmpty();
    }

    [Fact]
    public void Mudar_ARaiz_NuncaSomeNemGanhaPai()
    {
        var mapa = Mapa(No("a"));

        mapa.Mudar([new(Raiz, null, 5, "Outro nome")], [], [Raiz]);

        Ids(mapa).ShouldBe(["a", Raiz]);
        mapa.Nos.Single(n => n.Id == Raiz).ShouldBe(new NoDoMapaMental(Raiz, null, 0, "Outro nome"));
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
    public void ParaJson_ELer_DaoOMesmoConteudo()
    {
        var mapa = Mapa(No("a") with { Lado = 1, Cor = "vinho", Texto = "Ação" });
        mapa.Mudar([], [new("l", "a", Raiz, "leva a", true, new(1.5, -2), new(0, 3))], []);

        var lido = ConteudoDoMapaMental.Ler(mapa.ParaJson());

        lido.Nos.ShouldBe(mapa.Nos, ignoreOrder: true);
        lido.Ligacoes.ShouldBe(mapa.Ligacoes, ignoreOrder: true);
    }

    [Theory]
    [InlineData("<b>", "texto", null)]
    [InlineData("a", "   ", null)]
    [InlineData("a", "texto", "url(javascript:x)")]
    public void Validador_RecusaIdTextoOuCorInvalidos(string id, string texto, string? cor)
    {
        var request = new MudarMapaMentalRequest([new(id, Raiz, 1, texto, Cor: cor)], null, null);

        new MudarMapaMentalRequestValidator().Validate(request).IsValid.ShouldBeFalse();
    }

    [Fact]
    public void VoltarPara_DeixaComoAVersaoEDizOQueMudou()
    {
        var versao = Mapa(No("a") with { Nota = "segredo" }, No("b", "a"));
        var mapa = ConteudoDoMapaMental.Ler(versao.ParaJson());
        mapa.Mudar([No("b"), No("c", "b"), No("a", "c")], [new("l", "b", "c", "")], []);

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
        var request = new MudarMapaMentalRequest([No("a") with { Link = link }], null, null);

        new MudarMapaMentalRequestValidator().Validate(request).IsValid.ShouldBe(serve);
    }

    private static NoDoMapaMental No(string id, string pai = Raiz) => new(id, pai, 1, id);

    private static ConteudoDoMapaMental Mapa(params NoDoMapaMental[] nos)
    {
        var mapa = ConteudoDoMapaMental.Novo("Mapa");
        mapa.Mudar(nos, [], []);
        return mapa;
    }

    private static IEnumerable<string> Ids(ConteudoDoMapaMental mapa) => mapa.Nos.Select(n => n.Id).Order(StringComparer.Ordinal);
}
