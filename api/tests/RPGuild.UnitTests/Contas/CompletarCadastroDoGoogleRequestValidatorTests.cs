using RPGuild.Application.Contas;

namespace RPGuild.UnitTests.Contas;

public class CompletarCadastroDoGoogleRequestValidatorTests
{
    private readonly CompletarCadastroDoGoogleRequestValidator _validator = new();

    [Fact]
    public void Validate_DadosValidos_NaoTemErros() =>
        _validator.Validate(new CompletarCadastroDoGoogleRequest("token", "muirenn_01", "Muirenn")).IsValid.ShouldBeTrue();

    [Theory]
    [InlineData("", "muirenn", "Muirenn", nameof(CompletarCadastroDoGoogleRequest.TokenDeCadastro))]
    [InlineData("token", "mu", "Muirenn", nameof(CompletarCadastroDoGoogleRequest.Nick))]
    [InlineData("token", "muirenn!", "Muirenn", nameof(CompletarCadastroDoGoogleRequest.Nick))]
    [InlineData("token", "muirenn", "", nameof(CompletarCadastroDoGoogleRequest.Nome))]
    public void Validate_CampoInvalido_TemErroNoCampo(string token, string nick, string nome, string campo)
    {
        // Act
        var resultado = _validator.Validate(new CompletarCadastroDoGoogleRequest(token, nick, nome));

        // Assert
        resultado.Errors.ShouldContain(e => e.PropertyName == campo);
    }
}

public class DefinirSenhaRequestValidatorTests
{
    private readonly DefinirSenhaRequestValidator _validator = new();

    [Theory]
    [InlineData("senha1234", true)]
    [InlineData("curta1", false)]
    [InlineData("semnumeros", false)]
    [InlineData("", false)]
    public void Validate_SegueAPoliticaDoCadastro(string senha, bool valida) =>
        _validator.Validate(new DefinirSenhaRequest(senha)).IsValid.ShouldBe(valida);
}
