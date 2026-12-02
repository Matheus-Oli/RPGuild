using RPGuild.Application.Comum;

namespace RPGuild.Application.Contas;

public static class ErrosDeConta
{
    public static readonly Erro EmailEmUso = new(
        TipoErro.Conflito, "E-mail em uso", "Já existe uma conta com este e-mail.");

    public static readonly Erro NickEmUso = new(
        TipoErro.Conflito, "Nick em uso", "Este nick já está em uso.");

    public static readonly Erro CredenciaisInvalidas = new(
        TipoErro.NaoAutorizado, "Credenciais inválidas", "E-mail ou senha incorretos.");

    public static readonly Erro ContaBloqueada = new(
        TipoErro.Bloqueado, "Conta bloqueada", "Muitas tentativas de login. Tente de novo em 15 minutos.");

    public static readonly Erro TokenDeRedefinicaoInvalido = new(
        TipoErro.Validacao, "Token inválido", "O link de redefinição é inválido, já foi usado ou expirou. Peça um novo.");

    public static readonly Erro TokenDeTrocaDeEmailInvalido = new(
        TipoErro.Validacao, "Token inválido", "O link de confirmação é inválido, já foi usado ou expirou. Peça a troca de e-mail de novo.");

    public static readonly Erro SenhaIncorreta = new(
        TipoErro.Validacao, "Senha incorreta", "A senha informada não confere.");

    public static readonly Erro MesmoEmail = new(
        TipoErro.Validacao, "Mesmo e-mail", "O novo e-mail é igual ao atual.");

    public static readonly Erro AvatarForaDaPasta = new(
        TipoErro.Validacao, "Avatar inválido", "O avatar precisa ser um arquivo enviado por você pelo upload de avatar.");

    /// <summary>
    /// Extensão do 409 da exclusão da conta: as campanhas em que a pessoa é mestre.
    /// </summary>
    public const string ExtensaoCampanhas = "campaigns";

    public static Erro MestreDeCampanhas(IReadOnlyList<CampanhaDoMestreResponse> campanhas) => new(
        TipoErro.Conflito,
        "Mestre de campanhas",
        "Exclua estas campanhas antes de excluir a conta.",
        new Dictionary<string, object> { [ExtensaoCampanhas] = campanhas });

    public static readonly Erro SessaoInvalida = new(
        TipoErro.NaoAutorizado, "Sessão inválida", "Sua sessão expirou ou não é válida. Entre novamente.");
}
