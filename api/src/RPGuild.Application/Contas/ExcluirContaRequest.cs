namespace RPGuild.Application.Contas;

/// <param name="Senha">A senha atual; obrigatória para a conta que tem senha.</param>
/// <param name="IdToken">ID token novo do Google; confirma a exclusão da conta que não tem senha.</param>
public sealed record ExcluirContaRequest(string? Senha, string? IdToken = null);
