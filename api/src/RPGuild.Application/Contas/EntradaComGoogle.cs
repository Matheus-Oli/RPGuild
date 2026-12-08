namespace RPGuild.Application.Contas;

/// <summary>
/// Resultado do "Continuar com Google": a sessão aberta (conta que já existia) ou o cadastro pendente do nick.
/// Só um dos dois vem preenchido.
/// </summary>
public sealed record EntradaComGoogle(SessaoAutenticada? Sessao, CadastroPendenteDoGoogleResponse? Cadastro);

/// <summary>
/// Resposta de <c>POST /api/auth/google</c> para quem ainda não tem conta: falta escolher o nick.
/// </summary>
/// <param name="PrecisaDeNick">Sempre true; é o que o front confere para ir à tela do nick.</param>
public sealed record CadastroPendenteDoGoogleResponse(bool PrecisaDeNick, string TokenDeCadastro, string Nome, string Email);
