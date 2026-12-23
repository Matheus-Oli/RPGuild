namespace RPGuild.Application.Contas;

/// <param name="CorDoDado">Id de um dado pronto (slug) ou um dado personalizado (<c>#RRGGBB</c> ou <c>#RRGGBB/#RRGGBB/textura/material</c>); null = o padrão.</param>
/// <param name="CorDaBandeja">Um dos valores de <see cref="RegrasDePreferencias.CoresDaBandeja"/>; null = a bandeja padrão do front.</param>
public sealed record AtualizarPreferenciasRequest(string? CorDoDado, string? CorDaBandeja);
