namespace RPGuild.Application.Contas;

/// <summary>
/// Preferências do usuário. Cada campo é null quando a pessoa não escolheu (vale o padrão do front).
/// </summary>
/// <param name="DadoPersonalizado">O último dado personalizado que a pessoa salvou, mesmo que agora use outro; null se nunca fez um.</param>
public sealed record PreferenciasResponse(string? CorDoDado, string? CorDaBandeja, string? DadoPersonalizado);
