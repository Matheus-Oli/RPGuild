using FluentValidation.TestHelper;
using RPGuild.Application.Contas;

namespace RPGuild.UnitTests.Contas;

public class AtualizarPreferenciasRequestValidatorTests
{
    private readonly AtualizarPreferenciasRequestValidator _validator = new();

    [Theory]
    [InlineData(null)]
    [InlineData("dourado")]
    [InlineData("#2e6f73")]
    [InlineData("#2E6F73/#F3D48A/marmore/neon")]
    [InlineData("#2e6f73/#f3d48a/marmore/neon/cinzel")]
    [InlineData("#2e6f73/#f3d48a/marmore/neon/original/pedra")]
    [InlineData("#2e6f73/#f3d48a/glitter-rpguild/holografico/berkshire/porcelana")]
    public void Validate_DadoValido_NaoTemErros(string? dado)
    {
        // Act
        var resultado = _validator.TestValidate(new AtualizarPreferenciasRequest(dado, null));

        // Assert
        resultado.ShouldNotHaveAnyValidationErrors();
    }

    [Theory]
    [InlineData("")]
    [InlineData("Dourado")]
    [InlineData("#2e6f7")]
    [InlineData("#2e6f73/#f3d48a")]
    [InlineData("#2e6f73/#f3d48a/marmore/neon/cinzel/pedra/x")]
    [InlineData("#2e6f73/#f3d48a/glitter-rpguild-xx/holografico-x/berkshire/porcelana")]
    [InlineData("#2e6f73/#f3d48a/marmore/neon/fonte-comprida")]
    [InlineData("#2e6f73/#f3d48a/<b>/neon")]
    public void Validate_DadoForaDoFormato_TemErroEmCorDoDado(string dado)
    {
        // Act
        var resultado = _validator.TestValidate(new AtualizarPreferenciasRequest(dado, null));

        // Assert
        resultado.ShouldHaveValidationErrorFor(r => r.CorDoDado);
    }

    [Theory]
    [InlineData("red", true)]
    [InlineData("star-green", true)]
    [InlineData("star-pink", false)]
    public void Validate_CorDaBandeja_AceitaSoAsDaLista(string cor, bool valida)
    {
        // Act
        var resultado = _validator.TestValidate(new AtualizarPreferenciasRequest(null, cor));

        // Assert
        resultado.IsValid.ShouldBe(valida);
    }

    [Theory]
    [InlineData(12, "#2e6f73/#f3d48a/marble/neon", true)]
    [InlineData(13, "#2e6f73/#f3d48a/marble/neon", false)]
    [InlineData(1, "dourado", false)]
    [InlineData(1, null, false)]
    public void Validate_DadosSalvos_AceitaAteOLimiteESoPersonalizados(int quantos, string? dado, bool validos)
    {
        // Act
        var resultado = _validator.TestValidate(
            new AtualizarPreferenciasRequest(null, null, [.. Enumerable.Repeat(dado!, quantos)]));

        // Assert
        resultado.IsValid.ShouldBe(validos);
    }
}
