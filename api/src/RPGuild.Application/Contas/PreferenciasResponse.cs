namespace RPGuild.Application.Contas;

/// <summary>
/// Preferências de cor do usuário. Cada campo é null quando a pessoa não escolheu (vale o padrão do front).
/// </summary>
public sealed record PreferenciasResponse(string? CorDoDado, string? CorDaBandeja);
