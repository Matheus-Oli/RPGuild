using Microsoft.AspNetCore.Mvc;
using RPGuild.Application.Comum;

namespace RPGuild.Api.Http;

/// <summary>
/// As chaves de <c>errors</c> do 400 de validação com os nomes do contrato (<see cref="GlossarioDoContrato"/>), iguais aos
/// campos do JSON e da query. O ModelState não
/// diferencia caixa e guarda a chave com que o model binding registrou o campo (ex.: "From" de um parâmetro de query),
/// então o nome que a validação dá ("from") não basta: a troca é feita na resposta, para todas as chaves.
/// </summary>
public static class ChavesDeValidacao
{
    public static ValidationProblemDetails EmCamelCase(ValidationProblemDetails problema)
    {
        var erros = problema.Errors.ToList();
        problema.Errors.Clear();
        foreach (var (chave, mensagens) in erros)
        {
            var nome = CamelCase(chave);
            problema.Errors[nome] = problema.Errors.TryGetValue(nome, out var existentes) ? [.. existentes, .. mensagens] : mensagens;
        }

        return problema;
    }

    /// <summary>
    /// Para a resposta automática do [ApiController] (erro de model binding, antes da action).
    /// </summary>
    public static IActionResult EmCamelCase(IActionResult resultado)
    {
        if (resultado is ObjectResult { Value: ValidationProblemDetails problema })
        {
            EmCamelCase(problema);
        }

        return resultado;
    }

    // Cada segmento de um caminho ("Convidados[0]", "Request.Nome") vira o nome do contrato.
    private static string CamelCase(string chave) => GlossarioDoContrato.Caminho(chave);
}
