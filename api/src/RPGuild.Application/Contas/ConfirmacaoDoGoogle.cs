using RPGuild.Application.Comum;

namespace RPGuild.Application.Contas;

/// <summary>
/// Confirmação de uma ação sensível pelo Google, no lugar da senha, para a conta que não tem senha.
/// </summary>
public static class ConfirmacaoDoGoogle
{
    /// <summary>
    /// O token precisa ser válido (<paramref name="identidade"/> não nula), emitido há menos de
    /// <see cref="RegrasDeConta.IdadeMaximaDaConfirmacaoDoGoogle"/> e da mesma conta Google ligada ao perfil.
    /// Devolve null se a confirmação vale.
    /// </summary>
    public static Erro? Conferir(IdentidadeDoGoogle? identidade, DadosDoPerfil perfil, DateTimeOffset agora)
    {
        if (identidade is null || perfil.GoogleSubject is null || identidade.Subject != perfil.GoogleSubject)
        {
            return ErrosDeConta.ConfirmacaoDoGoogleInvalida;
        }

        // Um token antigo pode ter ficado para trás em outro lugar: a pessoa precisa escolher a conta agora.
        return agora - identidade.EmitidoEm > RegrasDeConta.IdadeMaximaDaConfirmacaoDoGoogle
            ? ErrosDeConta.ConfirmacaoDoGoogleInvalida
            : null;
    }
}
