namespace RPGuild.Application.Contas;

/// <param name="CorDoDado">Id de uma cor pronta (slug) ou hexadecimal <c>#RRGGBB</c>; null = o padrão.</param>
/// <param name="CorDaBandeja">Um dos valores de <see cref="RegrasDePreferencias.CoresDaBandeja"/>; null = a bandeja padrão do front.</param>
public sealed record AtualizarPreferenciasRequest(string? CorDoDado, string? CorDaBandeja);
