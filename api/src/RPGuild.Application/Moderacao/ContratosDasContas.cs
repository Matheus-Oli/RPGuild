using System.Text.Json.Serialization;
using FluentValidation;
using RPGuild.Application.Comum;

namespace RPGuild.Application.Moderacao;

public static class RegrasDasContas
{
    public const int MotivoTamanhoMaximo = 500;
    public const int DiasMaximo = 365;
    public const int BuscaTamanhoMaximo = 60;
}

/// <param name="Dias">Quantos dias a suspensão dura. Null: banimento, sem prazo.</param>
/// <param name="Motivo">A pessoa recebe por e-mail e lê ao tentar entrar.</param>
public sealed record BloquearContaRequest(
    [property: JsonPropertyName("days")] int? Dias,
    [property: JsonPropertyName("reason")] string? Motivo);

/// <param name="Ate">Null: banida.</param>
public sealed record BloqueioResponse(
    [property: JsonPropertyName("since")] DateTimeOffset Desde,
    [property: JsonPropertyName("until")] DateTimeOffset? Ate,
    [property: JsonPropertyName("reason")] string Motivo);

/// <param name="VistaEm">A última vez que entrou ou voltou ao site; null se nunca.</param>
/// <param name="ComoMestre">Campanhas em que é mestre: as que o banimento cancela ou, se já foi banida, as canceladas.</param>
/// <param name="Jogadores">Quantas pessoas jogam nessas campanhas, cada uma contada uma vez.</param>
/// <param name="Bloqueio">Null: conta normal.</param>
public sealed record ContaResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("nick")] string Nick,
    [property: JsonPropertyName("email")] string Email,
    [property: JsonPropertyName("avatarUrl")] string? AvatarUrl,
    [property: JsonPropertyName("createdAt")] DateTimeOffset CriadaEm,
    [property: JsonPropertyName("lastSeenAt")] DateTimeOffset? VistaEm,
    [property: JsonPropertyName("isAdmin")] bool EhAdministrador,
    [property: JsonPropertyName("gmCampaigns")] int ComoMestre,
    [property: JsonPropertyName("affectedPlayers")] int Jogadores,
    [property: JsonPropertyName("block")] BloqueioResponse? Bloqueio);

public sealed record PaginaDeContasResponse(
    [property: JsonPropertyName("items")] IReadOnlyList<ContaResponse> Itens,
    [property: JsonPropertyName("hasMore")] bool TemMais);

public static class ErrosDasContas
{
    public static readonly Erro NaoEncontrada = new(TipoErro.NaoEncontrado, "Conta não encontrada", "A pessoa pode ter excluído a conta.");

    public static readonly Erro EhAdministrador = new(
        TipoErro.Conflito, "Conta de administrador", "Um administrador não pode ser suspenso nem banido.");

    public static readonly Erro JaBanida = new(
        TipoErro.Conflito, "Conta já banida", "Desfaça o banimento antes de mudar.");

    public static readonly Erro SemBloqueio = new(
        TipoErro.Conflito, "Nada para desfazer", "A conta não está suspensa nem banida.");
}

public sealed class BloquearContaRequestValidator : AbstractValidator<BloquearContaRequest>
{
    public BloquearContaRequestValidator()
    {
        RuleFor(r => r.Dias).InclusiveBetween(1, RegrasDasContas.DiasMaximo)
            .WithMessage($"Escolha de 1 a {RegrasDasContas.DiasMaximo} dias.");
        RuleFor(r => r.Motivo)
            .Must(m => !string.IsNullOrWhiteSpace(m)).WithMessage("Escreva o motivo para a pessoa.")
            .MaximumLength(RegrasDasContas.MotivoTamanhoMaximo)
            .WithMessage($"Escreva até {RegrasDasContas.MotivoTamanhoMaximo} caracteres.");
    }
}
