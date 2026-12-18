namespace RPGuild.Application.Clocks;

/// <summary>
/// Criar ou editar um Clock (o mesmo corpo nos dois).
/// </summary>
/// <param name="Nome">De 1 a <see cref="RegrasDosClocks.NomeTamanhoMaximo"/> caracteres.</param>
/// <param name="Tipo">"progress" (Progresso) ou "threat" (Ameaça).</param>
/// <param name="Secoes">De 4 a 12. Ao editar para menos, as preenchidas param no novo total.</param>
/// <param name="VisivelParaJogadores">Desligado, só o mestre vê o Clock.</param>
public sealed record SalvarClockRequest(string? Nome, string? Tipo, int? Secoes, bool? VisivelParaJogadores);

/// <param name="Delta">Seções a preencher (positivo) ou apagar (negativo), de −12 a 12, sem 0. O resultado para em 0
/// e no total.</param>
public sealed record AvancarClockRequest(int? Delta);

/// <param name="ClockIds">Todos os Clocks da campanha, na ordem nova, sem repetir nem faltar.</param>
public sealed record OrdenarClocksRequest(IReadOnlyList<Guid>? ClockIds);

/// <param name="Tipo">"progress" ou "threat".</param>
/// <param name="Secoes">O total de seções (4 a 12).</param>
/// <param name="Preenchidas">As seções preenchidas (0 até o total).</param>
/// <param name="Ordem">A posição na lista (0 = primeiro).</param>
public sealed record ClockResponse(
    Guid Id,
    string Nome,
    string Tipo,
    int Secoes,
    int Preenchidas,
    bool VisivelParaJogadores,
    int Ordem);
