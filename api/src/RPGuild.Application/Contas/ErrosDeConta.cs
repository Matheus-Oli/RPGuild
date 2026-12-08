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

    public static readonly Erro GoogleIndisponivel = new(
        TipoErro.Indisponivel, "Google indisponível", "Entrar com o Google não está disponível no momento.");

    public static readonly Erro TokenDoGoogleInvalido = new(
        TipoErro.NaoAutorizado, "Token do Google inválido", "Não foi possível confirmar sua conta Google. Tente de novo.");

    public static readonly Erro GoogleDeOutraConta = new(
        TipoErro.Conflito, "Google de outra conta", "Este e-mail já está ligado a outra conta Google.");

    public static readonly Erro TokenDeCadastroInvalido = new(
        TipoErro.NaoAutorizado, "Tempo esgotado", "Tempo esgotado. Entre com o Google de novo.");

    public static readonly Erro GoogleJaCadastrado = new(
        TipoErro.Conflito, "Google em uso", "Já existe uma conta ligada a esta conta Google.");

    public static readonly Erro ContaSemSenha = new(
        TipoErro.Validacao, "Conta sem senha", "Defina uma senha antes.");

    public static readonly Erro ContaJaTemSenha = new(
        TipoErro.Conflito, "Conta já tem senha", "Esta conta já tem senha. Use a troca de senha.");

    public static readonly Erro ConfirmacaoDoGoogleInvalida = new(
        TipoErro.Validacao, "Confirmação inválida", "Confirme com a mesma conta Google ligada a esta conta.");

    public static readonly Erro SessaoInvalida = new(
        TipoErro.NaoAutorizado, "Sessão inválida", "Sua sessão expirou ou não é válida. Entre novamente.");
}
