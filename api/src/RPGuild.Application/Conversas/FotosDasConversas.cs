using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Uploads;

namespace RPGuild.Application.Conversas;

/// <summary>
/// As fotos das mensagens e dos grupos no storage: de quem são e quando saem dele.
/// </summary>
public sealed partial class FotosDasConversas(IConversaRepository conversas, IStorageService storage, ILogger<FotosDasConversas> logger)
{
    [GeneratedRegex(@"^messages/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|gif)\z")]
    private static partial Regex PathDeUpload();

    [GeneratedRegex(@"^groups/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|gif)\z")]
    private static partial Regex PathDeGrupo();

    /// <summary>
    /// Só entra foto que a própria pessoa subiu pelo site (tipo "message").
    /// </summary>
    public static bool EhDe(Guid userId, string? path) =>
        CaminhoDeFotoDeMensagem.PertenceAo(userId, path) && PathDeUpload().IsMatch(path!);

    /// <summary>
    /// A foto do grupo é a que o dono subiu pelo site (tipo "group").
    /// </summary>
    public static bool EhDeGrupo(Guid userId, string? path) =>
        CaminhoDeFotoDeGrupo.PertenceAo(userId, path) && PathDeGrupo().IsMatch(path!);

    /// <summary>
    /// Depois do commit: apaga do storage as fotos que nenhuma mensagem e nenhum grupo usam mais (um envio repetido pode ter posto a mesma foto em
    /// duas). Não para no meio se quem pediu fechar a página, e uma falha só vai para o log.
    /// </summary>
    public async Task ApagarSemUsoAsync(IReadOnlyCollection<string> paths)
    {
        foreach (var lote in paths.Distinct().Chunk(IStorageService.MaximoPorVez))
        {
            try
            {
                var emUso = await conversas.FotosEmUsoAsync(lote, CancellationToken.None);
                string[] sobraram = [.. lote.Where(path => !emUso.Contains(path))];
                if (sobraram.Length > 0)
                {
                    await storage.ApagarAsync(sobraram, CancellationToken.None);
                }
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Falha ao apagar fotos de conversas do storage: {Paths}", string.Join(", ", lote));
            }
        }
    }
}
