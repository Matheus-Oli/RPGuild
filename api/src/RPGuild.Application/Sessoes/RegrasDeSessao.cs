using System.Globalization;
using System.Text.RegularExpressions;
using FluentValidation;
using RPGuild.Application.Campanhas;
using RPGuild.Domain.Sessoes;

namespace RPGuild.Application.Sessoes;

public static partial class RegrasDeSessao
{
    public const int TituloTamanhoMaximo = 120;
    public const int DescricaoTamanhoMaximo = 2000;
    public const int ResumoTamanhoMaximo = 4000;
    public const int MotivoTamanhoMaximo = 200;
    public const int DuracaoMinima = 30;
    public const int DuracaoMaxima = 720;

    /// <summary>
    /// Intervalo máximo do GET /sessions (agenda).
    /// </summary>
    public static readonly TimeSpan IntervaloMaximoDaAgenda = TimeSpan.FromDays(62);

    public static IRuleBuilderOptions<T, string> TituloDaSessao<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(titulo => !string.IsNullOrWhiteSpace(titulo)).WithMessage("Informe o título da sessão.")
        .Must(titulo => titulo is null || titulo.Trim().Length <= TituloTamanhoMaximo)
        .WithMessage($"O título pode ter no máximo {TituloTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, string?> DescricaoDaSessao<T>(this IRuleBuilder<T, string?> regra) => regra
        .Must(texto => texto is null || texto.Trim().Length <= DescricaoTamanhoMaximo)
        .WithMessage($"O recado pode ter no máximo {DescricaoTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, string?> ResumoDaSessao<T>(this IRuleBuilder<T, string?> regra) => regra
        .Must(texto => texto is null || texto.Trim().Length <= ResumoTamanhoMaximo)
        .WithMessage($"O resumo pode ter no máximo {ResumoTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, int> DuracaoDaSessao<T>(this IRuleBuilder<T, int> regra) => regra
        .InclusiveBetween(DuracaoMinima, DuracaoMaxima)
        .WithMessage($"A duração precisa ficar entre {DuracaoMinima} e {DuracaoMaxima} minutos.");

    public const string FormatoComFuso = "Use data e hora ISO 8601 com fuso (ex.: 2026-12-01T20:00:00-03:00 ou 2026-12-01T23:00:00Z).";

    public static IRuleBuilderOptions<T, string> InicioDaSessao<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(texto => LerInstanteComFuso(texto) is not null).WithMessage($"Informe o início da sessão. {FormatoComFuso}");

    /// <summary>
    /// Texto opcional sem os espaços das pontas; vazio vira null.
    /// </summary>
    public static string? TextoOpcional(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();

    /// <summary>
    /// Em UTC e na precisão do Postgres (microssegundos): o que o POST devolve é o que o GET lê depois.
    /// </summary>
    public static DateTimeOffset EmUtc(DateTimeOffset instante)
    {
        var utc = instante.ToUniversalTime();
        return utc.AddTicks(-(utc.Ticks % (TimeSpan.TicksPerMillisecond / 1000)));
    }

    /// <summary>
    /// Data e hora ISO 8601 com fuso (Z ou ±hh:mm), como o GET /sessions exige no from e no to.
    /// </summary>
    public static DateTimeOffset? LerInstanteComFuso(string? texto)
    {
        if (string.IsNullOrWhiteSpace(texto) || !ComFuso().IsMatch(texto.Trim()))
        {
            return null;
        }

        return DateTimeOffset.TryParse(texto.Trim(), CultureInfo.InvariantCulture, DateTimeStyles.None, out var instante)
            ? instante
            : null;
    }

    [GeneratedRegex(@"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$", RegexOptions.IgnoreCase)]
    private static partial Regex ComFuso();
}

/// <summary>
/// A resposta como sai nas respostas, nos avisos e no banco: pending, going, not_going ou maybe.
/// </summary>
public static class TextoDaResposta
{
    public const string Pendente = "pending";
    public const string Vou = "going";
    public const string NaoVou = "not_going";
    public const string Talvez = "maybe";

    public static string Texto(this RespostaDaSessao resposta) => resposta switch
    {
        RespostaDaSessao.Pendente => Pendente,
        RespostaDaSessao.Vou => Vou,
        RespostaDaSessao.NaoVou => NaoVou,
        RespostaDaSessao.Talvez => Talvez,
        _ => throw new ArgumentOutOfRangeException(nameof(resposta), resposta, null),
    };

    public static RespostaDaSessao Ler(string texto) => texto switch
    {
        Pendente => RespostaDaSessao.Pendente,
        Vou => RespostaDaSessao.Vou,
        NaoVou => RespostaDaSessao.NaoVou,
        Talvez => RespostaDaSessao.Talvez,
        _ => throw new ArgumentException($"Resposta desconhecida: \"{texto}\".", nameof(texto)),
    };

    /// <summary>
    /// As que o convidado pode mandar no PATCH (pendente não).
    /// </summary>
    public static bool PodeResponder(string? texto) => texto is Vou or NaoVou or Talvez;
}

public static class TextoDoStatusDaSessao
{
    /// <summary>
    /// O status como fica gravado e sai nas respostas: scheduled ou canceled.
    /// </summary>
    public static string Texto(this StatusDaSessao status) => status == StatusDaSessao.Cancelada ? "canceled" : "scheduled";

    public static StatusDaSessao Ler(string texto) => texto switch
    {
        "scheduled" => StatusDaSessao.Agendada,
        "canceled" => StatusDaSessao.Cancelada,
        _ => throw new ArgumentException($"Status de sessão desconhecido: \"{texto}\".", nameof(texto)),
    };
}

public sealed class CriarSessaoRequestValidator : AbstractValidator<CriarSessaoRequest>
{
    public CriarSessaoRequestValidator()
    {
        RuleFor(r => r.Titulo).TituloDaSessao();
        RuleFor(r => r.Descricao).DescricaoDaSessao();
        RuleFor(r => r.Resumo).ResumoDaSessao();
        RuleFor(r => r.Inicio).InicioDaSessao();
        RuleFor(r => r.DuracaoMin).DuracaoDaSessao();
        RuleFor(r => r.Convidados).SemRepetidos();
    }
}

public sealed class EditarSessaoRequestValidator : AbstractValidator<EditarSessaoRequest>
{
    public EditarSessaoRequestValidator()
    {
        RuleFor(r => r.Titulo).TituloDaSessao();
        RuleFor(r => r.Descricao).DescricaoDaSessao();
        RuleFor(r => r.Resumo).ResumoDaSessao();
        RuleFor(r => r.Inicio).InicioDaSessao();
        RuleFor(r => r.DuracaoMin).DuracaoDaSessao();
    }
}

public sealed class MudarConvidadosRequestValidator : AbstractValidator<MudarConvidadosRequest>
{
    public MudarConvidadosRequestValidator()
    {
        RuleFor(r => r.UserIds)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Informe a lista de convidados (pode ser vazia).")
            .SemRepetidos();
    }
}

public sealed class ResponderSessaoRequestValidator : AbstractValidator<ResponderSessaoRequest>
{
    public ResponderSessaoRequestValidator()
    {
        RuleFor(r => r.Status)
            .Must(TextoDaResposta.PodeResponder)
            .WithMessage($"A resposta precisa ser {TextoDaResposta.Vou}, {TextoDaResposta.NaoVou} ou {TextoDaResposta.Talvez}.");
        RuleFor(r => r.Motivo)
            .Must(motivo => motivo is null || motivo.Trim().Length <= RegrasDeSessao.MotivoTamanhoMaximo)
            .WithMessage($"O motivo pode ter no máximo {RegrasDeSessao.MotivoTamanhoMaximo} caracteres.");
    }
}

public sealed class AgendaRequestValidator : AbstractValidator<AgendaRequest>
{
    public AgendaRequestValidator()
    {
        RuleFor(r => r.From)
            .Must(texto => RegrasDeSessao.LerInstanteComFuso(texto) is not null).WithMessage($"Informe o from. {RegrasDeSessao.FormatoComFuso}");
        RuleFor(r => r.To)
            .Must(texto => RegrasDeSessao.LerInstanteComFuso(texto) is not null).WithMessage($"Informe o to. {RegrasDeSessao.FormatoComFuso}");
        RuleFor(r => r)
            .Must(r => r.Inicio < r.Fim)
            .When(r => r.Inicio is not null && r.Fim is not null)
            .OverridePropertyName("to")
            .WithMessage("O to precisa ser depois do from.");
        RuleFor(r => r)
            .Must(r => r.Fim - r.Inicio <= RegrasDeSessao.IntervaloMaximoDaAgenda)
            .When(r => r.Inicio is not null && r.Fim is not null)
            .OverridePropertyName("to")
            .WithMessage($"O intervalo pode ter no máximo {RegrasDeSessao.IntervaloMaximoDaAgenda.TotalDays} dias.");
    }
}
