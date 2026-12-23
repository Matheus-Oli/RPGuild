using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Musicas;

namespace RPGuild.Api.Controllers;

/// <summary>
/// As músicas da campanha e o tocador da mesa: o mestre envia e controla, todos ouvem a mesma música no mesmo ponto.
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/music")]
public sealed class MusicaController(MusicaService musicas) : ControllerBase
{
    /// <summary>
    /// O que está tocando (qualquer membro) e a lista de músicas (só o mestre recebe).
    /// </summary>
    [HttpGet]
    [ProducesResponseType<MusicasDaCampanhaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obter(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await musicas.ObterAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, r => Ok(r));
    }

    /// <summary>
    /// Só o mestre. O corpo é o próprio arquivo (MP3, OGG, M4A ou WAV, até 20 MB); o nome e a duração vão na query.
    /// </summary>
    [HttpPost("tracks")]
    [RequestSizeLimit(RegrasDasMusicas.MaximoPorArquivo + 1024 * 1024)]
    [ProducesResponseType<MusicaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Enviar(
        Guid campaignId, [FromQuery] string? name, [FromQuery] int durationMs, CancellationToken cancellationToken)
    {
        var resultado = await musicas.EnviarAsync(
            User.Id(), campaignId, name, durationMs, Request.ContentLength, Request.Body, cancellationToken);
        return this.ParaResposta(resultado, m => StatusCode(StatusCodes.Status201Created, m));
    }

    /// <summary>
    /// Só o mestre. Põe um vídeo do YouTube na lista (só o id; toca pelo player do YouTube em cada navegador).
    /// </summary>
    [HttpPost("tracks/youtube")]
    [ProducesResponseType<MusicaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AdicionarDoYoutube(
        Guid campaignId, AdicionarDoYoutubeRequest request, CancellationToken cancellationToken)
    {
        var resultado = await musicas.AdicionarDoYoutubeAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, m => StatusCode(StatusCodes.Status201Created, m));
    }

    /// <summary>
    /// Só o mestre.
    /// </summary>
    [HttpPut("tracks/{trackId:guid}")]
    [ProducesResponseType<MusicaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Renomear(
        Guid campaignId, Guid trackId, RenomearMusicaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await musicas.RenomearAsync(User.Id(), campaignId, trackId, request, cancellationToken);
        return this.ParaResposta(resultado, m => Ok(m));
    }

    /// <summary>
    /// Só o mestre. Se era a que tocava, para para todos.
    /// </summary>
    [HttpDelete("tracks/{trackId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Apagar(Guid campaignId, Guid trackId, CancellationToken cancellationToken)
    {
        var resultado = await musicas.ApagarAsync(User.Id(), campaignId, trackId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Só o mestre: toca, pausa, troca a música, muda o ponto ou a repetição, para todos.
    /// </summary>
    [HttpPut("player")]
    [ProducesResponseType<TocadorResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Controlar(
        Guid campaignId, ControlarTocadorRequest request, CancellationToken cancellationToken)
    {
        var resultado = await musicas.ControlarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, t => Ok(t));
    }

    /// <summary>
    /// Só o mestre: silêncio, para a principal e tudo que toca por cima.
    /// </summary>
    [HttpDelete("player")]
    [ProducesResponseType<TocadorResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> PararTudo(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await musicas.PararTudoAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, t => Ok(t));
    }

    /// <summary>
    /// Só o mestre: toca um som por cima da principal, ou muda o volume e a repetição do que já toca.
    /// </summary>
    [HttpPut("player/layers/{trackId:guid}")]
    [ProducesResponseType<TocadorResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> TocarPorCima(
        Guid campaignId, Guid trackId, TocarPorCimaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await musicas.TocarPorCimaAsync(User.Id(), campaignId, trackId, request, cancellationToken);
        return this.ParaResposta(resultado, t => Ok(t));
    }

    /// <summary>
    /// Só o mestre: para um som que toca por cima.
    /// </summary>
    [HttpDelete("player/layers/{trackId:guid}")]
    [ProducesResponseType<TocadorResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> PararPorCima(Guid campaignId, Guid trackId, CancellationToken cancellationToken)
    {
        var resultado = await musicas.PararPorCimaAsync(User.Id(), campaignId, trackId, cancellationToken);
        return this.ParaResposta(resultado, t => Ok(t));
    }

    /// <summary>
    /// Só o mestre: como uma música dá lugar à outra, para a campanha toda.
    /// </summary>
    [HttpPut("player/transition")]
    [ProducesResponseType<TocadorResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MudarTransicao(
        Guid campaignId, MudarTransicaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await musicas.MudarTransicaoAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, t => Ok(t));
    }

    /// <summary>
    /// A música desta versão acabou: passa para a próxima da lista (qualquer membro avisa; vale o primeiro).
    /// </summary>
    [HttpPost("player/advance")]
    [ProducesResponseType<TocadorResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Avancar(Guid campaignId, AvancarTocadorRequest request, CancellationToken cancellationToken)
    {
        var resultado = await musicas.AvancarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, t => Ok(t));
    }

    /// <summary>
    /// O áudio, com suporte a Range. Sem login, como as imagens: o elemento de áudio não manda o token, e o nome é
    /// aleatório. O arquivo nunca muda, então o navegador guarda e não baixa de novo.
    /// </summary>
    [HttpGet("/api/music/{file}")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status206PartialContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public IActionResult Baixar(string file, [FromServices] IArquivosDeMusica arquivos)
    {
        if (arquivos.Caminho(file) is not { } caminho)
        {
            return NotFound();
        }

        Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        return PhysicalFile(caminho, FormatosDeMusica.TipoDoArquivo(file)!, enableRangeProcessing: true);
    }
}
