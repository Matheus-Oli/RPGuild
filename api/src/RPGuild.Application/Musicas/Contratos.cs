using System.Text.Json.Serialization;

namespace RPGuild.Application.Musicas;

/// <param name="Url">Relativa ao site ("/api/music/{arquivo}"), sem login: o elemento de áudio não manda header. Null num
/// vídeo do YouTube.</param>
/// <param name="YoutubeId">O id do vídeo, para o player do YouTube. Null num arquivo enviado.</param>
public sealed record MusicaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("url")] string? Url,
    [property: JsonPropertyName("youtubeId")] string? YoutubeId,
    [property: JsonPropertyName("durationMs")] int DuracaoMs,
    [property: JsonPropertyName("sizeBytes")] long TamanhoBytes);

/// <summary>
/// Um som por cima da principal. Repetindo, dá a volta desde <paramref name="IniciadoEm"/>.
/// </summary>
public sealed record SomPorCimaResponse(
    [property: JsonPropertyName("track")] MusicaResponse Musica,
    [property: JsonPropertyName("volume")] int Volume,
    [property: JsonPropertyName("loop")] bool Repete,
    [property: JsonPropertyName("startedAt")] DateTimeOffset IniciadoEm);

/// <param name="PosicaoMs">O ponto da música em <paramref name="IniciadaEm"/> (tocando) ou onde ela parou.</param>
/// <param name="IniciadaEm">Pode estar uns segundos no futuro: a anterior ainda está sumindo.</param>
/// <param name="Transicao">"cross" (cruza as duas), "fade" (uma some, a outra entra) ou "cut" (corte seco).</param>
/// <param name="Repeticao">"one" (repete a música) ou "all" (segue a lista).</param>
public sealed record TocadorResponse(
    [property: JsonPropertyName("track")] MusicaResponse? Musica,
    [property: JsonPropertyName("playing")] bool Tocando,
    [property: JsonPropertyName("positionMs")] int PosicaoMs,
    [property: JsonPropertyName("startedAt")] DateTimeOffset IniciadaEm,
    [property: JsonPropertyName("repeat")] string Repeticao,
    [property: JsonPropertyName("transition")] string Transicao,
    [property: JsonPropertyName("transitionMs")] int TransicaoMs,
    [property: JsonPropertyName("layers")] IReadOnlyList<SomPorCimaResponse> PorCima,
    [property: JsonPropertyName("version")] int Versao);

/// <param name="Musicas">A lista inteira só para o mestre; para o jogador vem vazia (o nome de uma faixa pode entregar a
/// cena).</param>
/// <param name="AgoraNoServidor">Para o navegador acertar a diferença entre o relógio dele e o do servidor.</param>
public sealed record MusicasDaCampanhaResponse(
    [property: JsonPropertyName("canControl")] bool PodeControlar,
    [property: JsonPropertyName("tracks")] IReadOnlyList<MusicaResponse> Musicas,
    [property: JsonPropertyName("player")] TocadorResponse Tocador,
    [property: JsonPropertyName("usedBytes")] long UsadoBytes,
    [property: JsonPropertyName("limitBytes")] long LimiteBytes,
    [property: JsonPropertyName("maxFileBytes")] long MaximoPorArquivoBytes,
    [property: JsonPropertyName("serverNow")] DateTimeOffset AgoraNoServidor);

/// <param name="DuracaoMs">Lida pelo player do YouTube no navegador do mestre.</param>
public sealed record AdicionarDoYoutubeRequest(
    [property: JsonPropertyName("videoId")] string? VideoId,
    [property: JsonPropertyName("name")] string? Nome,
    [property: JsonPropertyName("durationMs")] int DuracaoMs);

public sealed record RenomearMusicaRequest([property: JsonPropertyName("name")] string? Nome);

/// <param name="MusicaId">Null para parar e tirar a música.</param>
/// <param name="PosicaoMs">Null: continua do ponto atual se é a mesma música, ou começa do início.</param>
public sealed record ControlarTocadorRequest(
    [property: JsonPropertyName("trackId")] Guid? MusicaId,
    [property: JsonPropertyName("playing")] bool Tocando,
    [property: JsonPropertyName("positionMs")] int? PosicaoMs,
    [property: JsonPropertyName("repeat")] string? Repeticao);

/// <param name="Volume">De 0 a 100.</param>
public sealed record TocarPorCimaRequest(
    [property: JsonPropertyName("volume")] int Volume,
    [property: JsonPropertyName("loop")] bool Repete);

public sealed record MudarTransicaoRequest(
    [property: JsonPropertyName("type")] string? Tipo,
    [property: JsonPropertyName("durationMs")] int DuracaoMs);

/// <param name="Versao">A versão do tocador em que a música acabou.</param>
public sealed record AvancarTocadorRequest([property: JsonPropertyName("version")] int Versao);
