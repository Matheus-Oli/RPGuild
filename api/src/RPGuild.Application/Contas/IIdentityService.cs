using RPGuild.Application.Comum;
using RPGuild.Domain.Contas;

namespace RPGuild.Application.Contas;

/// <summary>
/// Porta para o armazenamento de usuários e senhas (ASP.NET Identity, na Infrastructure).
/// </summary>
public interface IIdentityService
{
    Task<Resultado<UsuarioResponse>> CriarUsuarioAsync(
        string nome, Nick nick, string email, string senha, CancellationToken cancellationToken);

    /// <summary>
    /// Cria a conta de quem entrou pelo Google: sem senha, com o e-mail já confirmado e o Google ligado.
    /// Erros: nick em uso, e-mail em uso, conta Google já ligada a outra conta.
    /// </summary>
    Task<Resultado<UsuarioResponse>> CriarUsuarioDoGoogleAsync(
        string nome, Nick nick, string email, string googleSubject, CancellationToken cancellationToken);

    /// <summary>
    /// Usuário ligado a esta conta Google, ou null.
    /// </summary>
    Task<DadosDoPerfil?> BuscarPorGoogleAsync(string googleSubject, CancellationToken cancellationToken);

    /// <summary>
    /// Liga a conta Google ao usuário e marca o e-mail como confirmado (o Google já o verificou).
    /// </summary>
    Task VincularGoogleAsync(Guid userId, string googleSubject, CancellationToken cancellationToken);

    /// <summary>
    /// Cria a primeira senha de uma conta sem senha. Erros: a conta já tem senha, ou usuário que não existe mais.
    /// </summary>
    Task<Resultado<UsuarioResponse>> DefinirSenhaAsync(Guid userId, string senha, CancellationToken cancellationToken);

    Task<Resultado<UsuarioResponse>> VerificarCredenciaisAsync(string email, string senha, CancellationToken cancellationToken);

    Task<DadosDoPerfil?> BuscarPerfilAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Usuário com este e-mail (sem diferenciar caixa), ou null.
    /// </summary>
    Task<DadosDoPerfil?> BuscarPorEmailAsync(string email, CancellationToken cancellationToken);

    /// <summary>
    /// Usuário com este nick já normalizado (<see cref="Nick.Normalizar"/>), ou null.
    /// </summary>
    Task<DadosDoPerfil?> BuscarPorNickAsync(string nickNormalizado, CancellationToken cancellationToken);

    /// <summary>
    /// Troca o e-mail (e o UserName) pelo pendente se o token for válido para ele, e limpa o pendente.
    /// Erros: token inválido, expirado ou já usado; e-mail tomado por outra conta depois do pedido.
    /// </summary>
    Task<Resultado<EmailTrocado>> ConfirmarTrocaDeEmailAsync(TokenOpaco token, CancellationToken cancellationToken);

    /// <summary>
    /// Troca a senha conferindo a atual. Erros: conta sem senha, senha atual incorreta.
    /// </summary>
    Task<Resultado<UsuarioResponse>> TrocarSenhaAsync(Guid userId, string atual, string nova, CancellationToken cancellationToken);

    /// <summary>
    /// Troca nome, nick, avatar e a apresentação. Erros: nick em uso por outro usuário, ou usuário que não existe mais.
    /// </summary>
    Task<Resultado<PerfilAtualizado>> AtualizarPerfilAsync(
        Guid userId, string nome, Nick nick, string? avatarPath, ApresentacaoDoPerfil apresentacao, CancellationToken cancellationToken);

    /// <summary>
    /// Troca as duas preferências (null = o padrão) e guarda o dado personalizado, se for um, e a lista de dados salvos (null = ver RegrasDePreferencias.DadosSalvos). Erro: usuário que não existe mais.
    /// </summary>
    Task<Resultado<PreferenciasResponse>> AtualizarPreferenciasAsync(
        Guid userId, string? corDoDado, string? corDaBandeja, IReadOnlyList<string>? dadosSalvos, CancellationToken cancellationToken);

    /// <summary>
    /// Confere a senha, grava o e-mail pendente e gera o token de troca. O e-mail atual não muda.
    /// Erros: conta sem senha, senha incorreta, mesmo e-mail, e-mail em uso por outra conta.
    /// </summary>
    Task<Resultado<DadosDeTrocaDeEmail>> PedirTrocaDeEmailAsync(
        Guid userId, string senha, string novoEmail, CancellationToken cancellationToken);

    /// <summary>
    /// Confere a senha atual com o bloqueio do login (o mesmo contador). Erros: senha incorreta, conta bloqueada, ou
    /// usuário que não existe mais.
    /// </summary>
    Task<Resultado<DadosDoPerfil>> ConferirSenhaAsync(Guid userId, string senha, CancellationToken cancellationToken);

    /// <summary>
    /// Apaga o usuário. O que tem cascade no banco vai junto; quem chama tira antes o que é restrict (fichas,
    /// documentos, pastas e convites de sessão).
    /// </summary>
    Task ExcluirAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Gera o token de redefinição de senha do usuário com este e-mail, ou null se não houver conta.
    /// </summary>
    Task<DadosDeRedefinicao?> GerarTokenDeRedefinicaoAsync(string email, CancellationToken cancellationToken);

    /// <summary>
    /// Troca a senha se o token for válido. Devolve false para token inválido, expirado ou já usado.
    /// </summary>
    Task<bool> RedefinirSenhaAsync(TokenOpaco token, string novaSenha, CancellationToken cancellationToken);
}
