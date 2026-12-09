using System.Text.Json;
using FluentValidation.TestHelper;
using RPGuild.Application.Comum;
using RPGuild.Application.Rolagens;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Rolagens;

namespace RPGuild.UnitTests.Rolagens;

public class RolagensEscondidasTests
{
    private static readonly DateTimeOffset Agora = new(2026, 12, 9, 15, 0, 0, TimeSpan.Zero);
    private static readonly Guid Mestre = Guid.NewGuid();
    private static readonly Guid Autor = Guid.NewGuid();
    private static readonly Guid Outro = Guid.NewGuid();

    private static Rolagem Nova(VisibilidadeDaRolagem visibilidade, Guid? autor = null) => Rolagem.Criar(
        Guid.NewGuid(),
        autor ?? Autor,
        null,
        null,
        OrigemDaRolagem.Bandeja,
        null,
        "1d20",
        "1d20",
        ModoDaRolagem.Normal,
        visibilidade,
        null,
        null,
        "[]",
        12,
        Agora);

    [Fact]
    public void PodeVerOsValores_Publica_TodosVeem()
    {
        var rolagem = Nova(VisibilidadeDaRolagem.Publica);

        Assert.True(RespostasDasRolagens.PodeVerOsValores(rolagem, Outro, Mestre));
    }

    [Fact]
    public void PodeVerOsValores_Escondida_SoQuemRolouEOMestre()
    {
        var rolagem = Nova(VisibilidadeDaRolagem.Escondida);

        Assert.True(RespostasDasRolagens.PodeVerOsValores(rolagem, Autor, Mestre));
        Assert.True(RespostasDasRolagens.PodeVerOsValores(rolagem, Mestre, Mestre));
        Assert.False(RespostasDasRolagens.PodeVerOsValores(rolagem, Outro, Mestre));
    }

    [Fact]
    public void PodeVerOsValores_Cega_NemOMestreVe()
    {
        var rolagem = Nova(VisibilidadeDaRolagem.CegaMestre);

        Assert.True(RespostasDasRolagens.PodeVerOsValores(rolagem, Autor, Mestre));
        Assert.False(RespostasDasRolagens.PodeVerOsValores(rolagem, Mestre, Mestre));
        Assert.False(RespostasDasRolagens.PodeVerOsValores(rolagem, Outro, Mestre));
    }

    [Theory]
    [InlineData(VisibilidadeDaRolagem.Escondida)]
    [InlineData(VisibilidadeDaRolagem.CegaMestre)]
    [InlineData(VisibilidadeDaRolagem.OcultaMestre)]
    public void Revelar_DepoisDeRevelada_TodosVeem(VisibilidadeDaRolagem visibilidade)
    {
        var rolagem = Nova(visibilidade);

        Assert.True(rolagem.Revelar(Agora));

        Assert.Equal(Agora, rolagem.ReveladaEm);
        Assert.True(RespostasDasRolagens.PodeVerOsValores(rolagem, Outro, Mestre));
        Assert.True(RespostasDasRolagens.PodeVerOsValores(rolagem, Mestre, Mestre));
    }

    [Fact]
    public void Revelar_DuasVezes_ASegundaNaoMuda()
    {
        var rolagem = Nova(VisibilidadeDaRolagem.Escondida);
        rolagem.Revelar(Agora);

        Assert.False(rolagem.Revelar(Agora.AddMinutes(1)));
        Assert.Equal(Agora, rolagem.ReveladaEm);
    }

    [Fact]
    public void Revelar_Publica_NaoTemOQueRevelar()
    {
        var rolagem = Nova(VisibilidadeDaRolagem.Publica);

        Assert.False(rolagem.Revelar(Agora));
        Assert.Null(rolagem.ReveladaEm);
    }

    [Theory]
    [InlineData("public")]
    [InlineData("hidden")]
    [InlineData("gm_hidden")]
    public void Validate_VisibilidadeQueSePodeEnviar_NaoTemErros(string visibilidade)
    {
        var resultado = new RolarRequestValidator().TestValidate(new RolarRequest(null, "tray", null, "1d20", null, visibilidade, null));

        resultado.ShouldNotHaveValidationErrorFor(r => r.Visibilidade);
    }

    [Fact]
    public void Validate_Cega_NaoSeEnvia()
    {
        var resultado = new RolarRequestValidator().TestValidate(new RolarRequest(null, "tray", null, "1d20", null, "gm_blind", null));

        resultado.ShouldHaveValidationErrorFor(r => r.Visibilidade);
    }

    [Fact]
    public void OpcoesDeRegras_JsonAntigoSemOCampo_DeixaEsconder()
    {
        var json = "{\"allowRolledAbilities\":false,\"allowRolledHp\":true,\"optionalRules\":[]}";
        var opcoes = JsonSerializer.Deserialize<OpcoesDeRegras>(
            json, new JsonSerializerOptions { PropertyNamingPolicy = GlossarioDoContrato.Instancia })!;

        Assert.True(opcoes.PermitirRolagensEscondidas);
        Assert.True(opcoes.PermitirPvRolado);
    }

    [Fact]
    public void OpcoesDeRegras_Desligada_SaiNoJson()
    {
        var opcoes = OpcoesDeRegras.Padrao with { PermitirRolagensEscondidas = false };
        var json = JsonSerializer.Serialize(opcoes, new JsonSerializerOptions { PropertyNamingPolicy = GlossarioDoContrato.Instancia });

        Assert.Contains("\"allowHiddenRolls\":false", json);
        Assert.NotEqual(OpcoesDeRegras.Padrao, opcoes);
    }
}
