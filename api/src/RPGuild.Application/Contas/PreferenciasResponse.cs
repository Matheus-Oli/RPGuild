namespace RPGuild.Application.Contas;

/// <summary>
/// Preferências do usuário. Cada campo é null quando a pessoa não escolheu (vale o padrão do front).
/// </summary>
/// <param name="DadoPersonalizado">O último dado personalizado que a pessoa salvou, mesmo que agora use outro; null se nunca fez um.</param>
/// <param name="DadosSalvos">Os dados personalizados guardados, na ordem em que foram criados.</param>
public sealed record PreferenciasResponse(string? CorDoDado, string? CorDaBandeja, string? DadoPersonalizado, IReadOnlyList<string> DadosSalvos);
