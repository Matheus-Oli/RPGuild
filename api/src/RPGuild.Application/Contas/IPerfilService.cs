using RPGuild.Application.Comum;

namespace RPGuild.Application.Contas;

/// <summary>
/// Casos de uso do próprio usuário logado (/api/me).
/// </summary>
public interface IPerfilService
{
    Task<Resultado<PerfilResponse>> ObterAsync(Guid userId, CancellationToken cancellationToken);

    Task<Resultado<PerfilResponse>> AtualizarAsync(Guid userId, AtualizarPerfilRequest request, CancellationToken cancellationToken);

    Task<Resultado<PreferenciasResponse>> AtualizarPreferenciasAsync(
        Guid userId, AtualizarPreferenciasRequest request, CancellationToken cancellationToken);

    Task<Resultado<Vazio>> PedirTrocaDeEmailAsync(Guid userId, TrocarEmailRequest request, CancellationToken cancellationToken);

    /// <param name="sessaoAtual">Claim "sid" do Bearer, se veio um; essa sessão continua aberta.</param>
    Task<Resultado<Vazio>> ConfirmarTrocaDeEmailAsync(
        ConfirmarTrocaDeEmailRequest request, Guid? sessaoAtual, CancellationToken cancellationToken);

    /// <summary>
    /// Cria a primeira senha da conta que entrou pelo Google, sem pedir a atual (não há). Erro: a conta já tem senha.
    /// </summary>
    /// <param name="sessaoAtual">Claim "sid" do Bearer; essa sessão continua aberta.</param>
    Task<Resultado<Vazio>> DefinirSenhaAsync(
        Guid userId, DefinirSenhaRequest request, Guid? sessaoAtual, CancellationToken cancellationToken);

    /// <param name="sessaoAtual">Claim "sid" do Bearer; essa sessão continua aberta.</param>
    Task<Resultado<Vazio>> TrocarSenhaAsync(
        Guid userId, TrocarSenhaRequest request, Guid? sessaoAtual, CancellationToken cancellationToken);
}
