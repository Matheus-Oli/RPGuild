using System.Text.RegularExpressions;
using FluentValidation;
using RPGuild.Application.Comum;
using RPGuild.Domain.Musicas;

namespace RPGuild.Application.Musicas;

public static class RegrasDasMusicas
{
    public const long MaximoPorArquivo = 20 * 1024 * 1024;
    public const long MaximoPorCampanha = 200 * 1024 * 1024;

    /// <summary>
    /// Os vídeos do YouTube não ocupam o disco, mas a lista não cresce sem fim.
    /// </summary>
    public const int MaximoDeVideos = 200;

    public const int DuracaoMinimaMs = 1000;
    public const int DuracaoMaximaMs = 6 * 60 * 60 * 1000;

    /// <summary>
    /// Com a campanha vazia por mais que isso, a música é pausada: ninguém é recebido por ela dias depois.
    /// </summary>
    public static readonly TimeSpan PausaComMesaVazia = TimeSpan.FromMinutes(5);

    /// <summary>
    /// Folga do "avançar": o relógio do navegador e a duração do arquivo não são exatos.
    /// </summary>
    public static readonly TimeSpan FolgaDoFim = TimeSpan.FromSeconds(2);
}

/// <summary>
/// Os formatos aceitos, reconhecidos pelos primeiros bytes (o tipo que o navegador manda não é confiável).
/// </summary>
public static class FormatosDeMusica
{
    public const int BytesParaReconhecer = 12;

    private static readonly Dictionary<string, string> TiposPorExtensao = new(StringComparer.Ordinal)
    {
        ["mp3"] = "audio/mpeg",
        ["ogg"] = "audio/ogg",
        ["m4a"] = "audio/mp4",
        ["wav"] = "audio/wav",
    };

    /// <summary>
    /// A extensão do formato, ou null se não é um dos aceitos.
    /// </summary>
    public static string? Reconhecer(ReadOnlySpan<byte> b)
    {
        if (b.StartsWith("ID3"u8))
        {
            return "mp3";
        }

        if (b.StartsWith("OggS"u8))
        {
            return "ogg";
        }

        if (b.Length >= 12 && b.StartsWith("RIFF"u8) && b[8..].StartsWith("WAVE"u8))
        {
            return "wav";
        }

        if (b.Length >= 8 && b[4..].StartsWith("ftyp"u8))
        {
            return "m4a";
        }

        // MP3 sem etiqueta ID3: começa direto num quadro MPEG de camada III.
        return b.Length >= 2 && b[0] == 0xFF && (b[1] & 0xE0) == 0xE0 && (b[1] & 0x06) == 0x02 ? "mp3" : null;
    }

    public static string NovoArquivo(string extensao) => $"{Guid.NewGuid():N}.{extensao}";

    /// <summary>
    /// O content type de um nome gerado por <see cref="NovoArquivo"/>; null para qualquer outro nome (inclusive com
    /// caminho no meio).
    /// </summary>
    public static string? TipoDoArquivo(string arquivo)
    {
        var partes = arquivo.Split('.');
        return partes.Length == 2 && Guid.TryParseExact(partes[0], "N", out _)
            ? TiposPorExtensao.GetValueOrDefault(partes[1])
            : null;
    }
}

public static class ErrosDasMusicas
{
    public static readonly Erro MusicaNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Música não encontrada", "A música não existe ou não é desta campanha.");

    public static readonly Erro NomeInvalido = new(
        TipoErro.Validacao, "Nome inválido", $"Dê um nome de até {MusicaDaCampanha.NomeTamanhoMaximo} caracteres à música.");

    public static readonly Erro DuracaoInvalida = new(
        TipoErro.Validacao, "Duração inválida", "Não foi possível ler a duração da música.");

    public static readonly Erro FormatoInvalido = new(
        TipoErro.Validacao, "Formato não aceito", "Envie um arquivo MP3, OGG, M4A ou WAV.");

    public static readonly Erro ArquivoGrande = new(
        TipoErro.Validacao, "Arquivo grande demais", "Cada música pode ter no máximo 20 MB.");

    public static readonly Erro SemEspacoNaCampanha = new(
        TipoErro.Conflito,
        "Sem espaço na campanha",
        "As músicas da campanha podem somar até 200 MB. Apague alguma para enviar esta.",
        new Dictionary<string, object> { ["code"] = "music_campaign_full" });

    public static readonly Erro MuitosVideos = new(
        TipoErro.Conflito,
        "Vídeos demais na campanha",
        $"A campanha pode ter até {RegrasDasMusicas.MaximoDeVideos} músicas do YouTube. Apague alguma para adicionar esta.",
        new Dictionary<string, object> { ["code"] = "music_youtube_full" });

    public static readonly Erro VideoPorCima = new(
        TipoErro.Validacao, "Vídeo não toca por cima", "Um vídeo do YouTube só toca como música principal.");

    public static readonly Erro MuitosSonsPorCima = new(
        TipoErro.Conflito,
        "Sons demais por cima",
        $"Podem tocar até {SomPorCima.MaximoPorVez} sons por cima ao mesmo tempo. Pare algum para tocar este.",
        new Dictionary<string, object> { ["code"] = "music_layers_full" });

    public static readonly Erro SemEspacoNoServidor = new(
        TipoErro.Indisponivel, "Envio indisponível", "O RPGuild está sem espaço para músicas agora. Tente mais tarde.");
}

public sealed partial class AdicionarDoYoutubeRequestValidator : AbstractValidator<AdicionarDoYoutubeRequest>
{
    public AdicionarDoYoutubeRequestValidator()
    {
        RuleFor(r => r.VideoId)
            .Must(id => id is not null && IdDoVideo().IsMatch(id)).WithMessage("O link do YouTube é inválido.");
        RuleFor(r => r.Nome)
            .Cascade(CascadeMode.Stop)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome à música.")
            .MaximumLength(MusicaDaCampanha.NomeTamanhoMaximo)
            .WithMessage($"O nome pode ter no máximo {MusicaDaCampanha.NomeTamanhoMaximo} caracteres.");
        RuleFor(r => r.DuracaoMs)
            .InclusiveBetween(RegrasDasMusicas.DuracaoMinimaMs, RegrasDasMusicas.DuracaoMaximaMs)
            .WithMessage("O vídeo precisa ter até 6 horas e não pode ser uma transmissão ao vivo.");
    }

    [GeneratedRegex(@"\A[A-Za-z0-9_-]{11}\z")]
    private static partial Regex IdDoVideo();
}

public sealed class RenomearMusicaRequestValidator : AbstractValidator<RenomearMusicaRequest>
{
    public RenomearMusicaRequestValidator()
    {
        RuleFor(r => r.Nome)
            .Cascade(CascadeMode.Stop)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome à música.")
            .MaximumLength(MusicaDaCampanha.NomeTamanhoMaximo)
            .WithMessage($"O nome pode ter no máximo {MusicaDaCampanha.NomeTamanhoMaximo} caracteres.");
    }
}

public sealed class ControlarTocadorRequestValidator : AbstractValidator<ControlarTocadorRequest>
{
    public ControlarTocadorRequestValidator()
    {
        RuleFor(r => r.PosicaoMs)
            .InclusiveBetween(0, RegrasDasMusicas.DuracaoMaximaMs).WithMessage("O ponto da música é inválido.");
        RuleFor(r => r.Repeticao)
            .Must(r => r is TocadorDaCampanha.RepetirUma or TocadorDaCampanha.RepetirTodas)
            .WithMessage("A repetição é \"one\" ou \"all\".");
    }
}

public sealed class MudarTransicaoRequestValidator : AbstractValidator<MudarTransicaoRequest>
{
    public MudarTransicaoRequestValidator()
    {
        RuleFor(r => r.Tipo)
            .Must(t => t is TocadorDaCampanha.TransicaoCruzar or TocadorDaCampanha.TransicaoSumir or TocadorDaCampanha.TransicaoCorte)
            .WithMessage("A transição é \"cross\", \"fade\" ou \"cut\".");
        RuleFor(r => r.DuracaoMs)
            .InclusiveBetween(0, TocadorDaCampanha.TransicaoMaximaMs).WithMessage("A transição pode ter de 0 a 10 segundos.");
    }
}

public sealed class TocarPorCimaRequestValidator : AbstractValidator<TocarPorCimaRequest>
{
    public TocarPorCimaRequestValidator()
    {
        RuleFor(r => r.Volume)
            .InclusiveBetween(0, SomPorCima.VolumeMaximo).WithMessage("O volume vai de 0 a 100.");
    }
}
