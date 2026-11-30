using RPGuild.Application.Comum;
using RPGuild.Domain.Tours;

namespace RPGuild.Application.Tours;

public static class ErrosDeTours
{
    public static readonly Erro TourDesconhecido = new(
        TipoErro.Validacao, "Tour inválido", $"O tour precisa ser um destes: {string.Join(", ", Tour.Todos)}.");

    public static readonly Erro VersaoInvalida = new(
        TipoErro.Validacao, "Versão inválida", "A versão do tour precisa ser 1 ou maior.");
}
