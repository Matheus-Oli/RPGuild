namespace RPGuild.Application.Contas;

/// <summary>
/// Uma campanha em que a pessoa é mestre, no 409 da exclusão da conta (extensão <c>campaigns</c>).
/// </summary>
public sealed record CampanhaDoMestreResponse(Guid Id, string Nome);
