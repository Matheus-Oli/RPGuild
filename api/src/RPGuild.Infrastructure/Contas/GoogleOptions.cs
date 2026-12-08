namespace RPGuild.Infrastructure.Contas;

/// <summary>
/// "Continuar com Google". Sem o Client ID, os endpoints do Google respondem 503 e o resto da API funciona.
/// </summary>
public sealed class GoogleOptions
{
    public const string Secao = "Google";

    /// <summary>
    /// Client ID OAuth (tipo "Aplicativo da Web") do Google Cloud; o mesmo do VITE_GOOGLE_CLIENT_ID do front.
    /// </summary>
    public string ClientId { get; set; } = string.Empty;
}
