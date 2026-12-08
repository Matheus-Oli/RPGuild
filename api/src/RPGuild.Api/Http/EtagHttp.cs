using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;
using RPGuild.Application.Conteudo;

namespace RPGuild.Api.Http;

/// <summary>
/// ETag e 304 do catálogo do Conteúdo D&amp;D. O navegador guarda a resposta e revalida sempre (private, no-cache).
/// </summary>
public static class EtagHttp
{
    public const string CacheControl = "private, no-cache";

    /// <summary>
    /// As ETags do If-None-Match, sem o W/ (a comparação do If-None-Match é a fraca). <c>*</c> vale para qualquer uma.
    /// </summary>
    public static IReadOnlySet<string> EtagsDoCliente(this ControllerBase controller)
    {
        var etags = new HashSet<string>(StringComparer.Ordinal);
        if (EntityTagHeaderValue.TryParseList(controller.Request.Headers.IfNoneMatch, out var lista))
        {
            foreach (var etag in lista)
            {
                etags.Add(etag.Tag.ToString());
            }
        }

        return etags;
    }

    public static IActionResult ComEtag<T>(this ControllerBase controller, RespostaComEtag<T> resposta)
        where T : class
    {
        controller.Response.Headers.ETag = resposta.Etag;
        controller.Response.Headers.CacheControl = CacheControl;
        return resposta.Valor is null ? controller.StatusCode(StatusCodes.Status304NotModified) : controller.Ok(resposta.Valor);
    }
}
