namespace RPGuild.Application.Contas;

/// <summary>
/// O que o Google disse de quem ainda não tem conta, guardado no token de cadastro até a pessoa escolher o nick.
/// </summary>
public sealed record CadastroDoGoogle(string Subject, string Email, string Nome);

/// <summary>
/// Token curto, assinado pela API, entre o "Continuar com Google" e o "Escolha seu nick". Não serve como access token.
/// </summary>
public interface ITokenDeCadastroDoGoogle
{
    string Gerar(CadastroDoGoogle cadastro);

    /// <summary>
    /// Os dados do token, ou null se ele for inválido ou já tiver vencido.
    /// </summary>
    Task<CadastroDoGoogle?> LerAsync(string token);
}
