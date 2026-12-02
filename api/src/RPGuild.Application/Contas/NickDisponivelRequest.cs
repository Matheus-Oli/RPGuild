namespace RPGuild.Application.Contas;

/// <summary>
/// Query de <c>GET /api/auth/nick-available?nick=</c>. Sem o parâmetro, o nick vazio cai na regra do cadastro (400).
/// </summary>
public sealed record NickDisponivelRequest(string Nick = "");
