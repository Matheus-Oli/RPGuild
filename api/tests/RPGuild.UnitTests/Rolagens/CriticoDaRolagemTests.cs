using RPGuild.Application.Rolagens;
using RPGuild.Domain.Rolagens;

namespace RPGuild.UnitTests.Rolagens;

public class CriticoDaRolagemTests
{
    private const int Dnd = 1;

    private static Rolagem Nova(string resultados, string? teste = null) => Rolagem.Criar(
        Guid.NewGuid(), Guid.NewGuid(), null, null, OrigemDaRolagem.Bandeja, null, "1d20", "1d20", ModoDaRolagem.Normal,
        VisibilidadeDaRolagem.Publica, teste, null, resultados, 1, DateTimeOffset.UnixEpoch);

    private static string D20(params (int Valor, bool Descartado)[] dados) =>
        $$"""[{"sides":20,"dice":[{{string.Join(',', dados.Select(d => $$"""{"value":{{d.Valor}},"dropped":{{(d.Descartado ? "true" : "false")}}}"""))}}]},{"constant":5}]""";

    [Fact]
    public void Dnd_VinteEUmNaturais_ContamSoNoDadoQueValeu()
    {
        Assert.Equal(Critico.Sucesso, CriticoDaRolagem.Ler(Dnd, Nova(D20((20, false)))));
        Assert.Equal(Critico.Falha, CriticoDaRolagem.Ler(Dnd, Nova(D20((1, false)))));
        Assert.Equal(Critico.Nenhum, CriticoDaRolagem.Ler(Dnd, Nova(D20((12, false)))));
        Assert.Equal(Critico.Nenhum, CriticoDaRolagem.Ler(Dnd, Nova(D20((20, true), (7, false)))));
        Assert.Equal(Critico.Nenhum, CriticoDaRolagem.Ler(Dnd, Nova("""[{"sides":6,"dice":[{"value":1,"dropped":false}]}]""")));
    }

    [Theory]
    [InlineData("critical", Critico.Sucesso)]
    [InlineData("fumble", Critico.Falha)]
    [InlineData("extreme", Critico.Nenhum)]
    public void Coc_ValeONivelDoTeste(string nivel, Critico esperado) =>
        Assert.Equal(esperado, CriticoDaRolagem.Ler(
            CriticoDaRolagem.CallOfCthulhu, Nova("[]", $$"""{"type":"skill","key":"x","level":"{{nivel}}"}""")));

    [Fact]
    public void Coc_VinteNumD20_NaoConta() =>
        Assert.Equal(Critico.Nenhum, CriticoDaRolagem.Ler(CriticoDaRolagem.CallOfCthulhu, Nova(D20((20, false)))));

    [Theory]
    [InlineData("true", "false", Critico.Sucesso)]
    [InlineData("false", "true", Critico.Falha)]
    [InlineData("false", "false", Critico.Nenhum)]
    public void Fu_ValeOCriticalEOFumble(string critical, string fumble, Critico esperado) =>
        Assert.Equal(esperado, CriticoDaRolagem.Ler(
            CriticoDaRolagem.FabulaUltima, Nova("[]", $$"""{"type":"fu_check","key":"x","critical":{{critical}},"fumble":{{fumble}}}""")));
}
