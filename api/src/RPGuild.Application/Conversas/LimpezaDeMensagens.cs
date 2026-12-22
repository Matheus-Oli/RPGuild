namespace RPGuild.Application.Conversas;

/// <summary>
/// Job diário (Hangfire): apaga as mensagens privadas com mais de um ano, com as fotos.
/// </summary>
public sealed class LimpezaDeMensagens(IConversaRepository conversas, FotosDasConversas fotos, TimeProvider relogio)
{
    public const string IdDoJob = "limpeza-de-mensagens";

    public async Task ExecutarAsync(CancellationToken cancellationToken) =>
        await fotos.ApagarSemUsoAsync(
            await conversas.ApagarMensagensAntesDeAsync(relogio.GetUtcNow().AddYears(-1), cancellationToken));
}
