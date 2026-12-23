using RPGuild.Domain.Notificacoes;

namespace RPGuild.Application.Notificacoes;

/// <param name="Rota">A página do site que o toque no aviso abre (ex.: /mensagens/{id}).</param>
/// <param name="Assunto">Um aviso novo do mesmo assunto toma o lugar do anterior na tela do aparelho.</param>
public sealed record AvisoNoAparelho(string Titulo, string Texto, string Rota, Guid Assunto);

/// <summary>
/// Manda avisos aos aparelhos (Web Push, na Infrastructure).
/// </summary>
public interface IEnvioDePush
{
    string ChavePublica { get; }

    /// <summary>
    /// Falha de um aparelho não impede os outros. Devolve os ids das assinaturas que não existem mais, para apagar.
    /// </summary>
    Task<IReadOnlyCollection<Guid>> EnviarAsync(
        IReadOnlyCollection<AssinaturaDePush> para, AvisoNoAparelho aviso, CancellationToken cancellationToken);
}
