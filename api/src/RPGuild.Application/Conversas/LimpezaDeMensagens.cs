namespace RPGuild.Application.Conversas;

/// <summary>
/// Job diário (Hangfire): apaga as mensagens privadas com mais de um ano.
/// </summary>
public sealed class LimpezaDeMensagens(IConversaRepository conversas, TimeProvider relogio)
{
    public const string IdDoJob = "limpeza-de-mensagens";

    public Task ExecutarAsync(CancellationToken cancellationToken) =>
        conversas.ApagarMensagensAntesDeAsync(relogio.GetUtcNow().AddYears(-1), cancellationToken);
}
