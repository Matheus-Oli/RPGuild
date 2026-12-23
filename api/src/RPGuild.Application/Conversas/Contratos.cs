using System.Text.Json.Serialization;
using FluentValidation;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Taberna;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

public sealed record AbrirConversaRequest(Guid UserId);

public sealed record CriarGrupoRequest(string Nome, IReadOnlyList<Guid> UserIds);

public sealed record RenomearGrupoRequest(string Nome);

public sealed record AdicionarAoGrupoRequest(IReadOnlyList<Guid> UserIds);

/// <param name="Texto">Pode faltar quando há foto.</param>
public sealed record EnviarMensagemRequest(string? Texto = null, [property: JsonPropertyName("image")] FotoDaMensagemRequest? Foto = null);

/// <param name="Path">O path devolvido por POST /api/uploads/sign, com o tipo "message".</param>
public sealed record FotoDaMensagemRequest(
    string? Path, [property: JsonPropertyName("width")] int Largura, [property: JsonPropertyName("height")] int Altura);

/// <param name="MensagemId">A última mensagem que apareceu na tela; sem ela, tudo até agora.</param>
public sealed record LerConversaRequest([property: JsonPropertyName("messageId")] Guid? MensagemId = null);

/// <param name="Cursor">O <c>nextCursor</c> da página anterior; sem ele, começa das mais novas.</param>
/// <param name="Limite">Quantas por página: padrão 30, no máximo 50.</param>
public sealed record ListarMensagensRequest(string? Cursor = null, int? Limite = null)
{
    public const int LimitePadrao = 30;
    public const int LimiteMaximo = 50;

    public int LimiteEfetivo => Math.Min(Limite ?? LimitePadrao, LimiteMaximo);
}

public static class RegrasDaConversa
{
    /// <summary>
    /// Sem os espaços das pontas e sem o caractere nulo, que o Postgres não guarda.
    /// </summary>
    public static string Limpar(string? texto) => (texto ?? string.Empty).Replace("\0", string.Empty, StringComparison.Ordinal).Trim();

    public static IRuleBuilderOptions<T, string> NomeDeGrupo<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(nome => Limpar(nome).Length > 0).WithMessage("Dê um nome ao grupo.")
        .Must(nome => Limpar(nome).Length <= Conversa.NomeTamanhoMaximo)
        .WithMessage($"O nome do grupo pode ter até {Conversa.NomeTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, IReadOnlyList<Guid>> Amigos<T>(this IRuleBuilder<T, IReadOnlyList<Guid>> regra) => regra
        .Must(ids => ids is { Count: > 0 }).WithMessage("Escolha pelo menos um amigo.")
        .Must(ids => ids is null || ids.Count < Conversa.MaximoDeMembros)
        .WithMessage($"Um grupo pode ter até {Conversa.MaximoDeMembros} pessoas.");
}

public sealed class CriarGrupoRequestValidator : AbstractValidator<CriarGrupoRequest>
{
    public CriarGrupoRequestValidator()
    {
        RuleFor(r => r.Nome).Cascade(CascadeMode.Stop).NomeDeGrupo();
        RuleFor(r => r.UserIds).Cascade(CascadeMode.Stop).Amigos();
    }
}

public sealed class RenomearGrupoRequestValidator : AbstractValidator<RenomearGrupoRequest>
{
    public RenomearGrupoRequestValidator() => RuleFor(r => r.Nome).Cascade(CascadeMode.Stop).NomeDeGrupo();
}

public sealed class AdicionarAoGrupoRequestValidator : AbstractValidator<AdicionarAoGrupoRequest>
{
    public AdicionarAoGrupoRequestValidator() => RuleFor(r => r.UserIds).Cascade(CascadeMode.Stop).Amigos();
}

public sealed class EnviarMensagemRequestValidator : AbstractValidator<EnviarMensagemRequest>
{
    private const int LadoMaximo = 20_000;

    public EnviarMensagemRequestValidator()
    {
        RuleFor(r => r.Texto)
            .Cascade(CascadeMode.Stop)
            .Must((r, texto) => r.Foto is not null || RegrasDaConversa.Limpar(texto).Length > 0).WithMessage("Escreva uma mensagem.")
            .Must(texto => RegrasDaConversa.Limpar(texto).Length <= MensagemDaConversa.TextoTamanhoMaximo)
            .WithMessage($"A mensagem pode ter até {MensagemDaConversa.TextoTamanhoMaximo} caracteres.");

        // De quem é o path, o serviço confere.
        RuleFor(r => r.Foto)
            .Must(foto => foto is null || (foto.Largura is > 0 and <= LadoMaximo && foto.Altura is > 0 and <= LadoMaximo))
            .WithMessage("O tamanho da foto é inválido.");
    }
}

public sealed class ListarMensagensRequestValidator : AbstractValidator<ListarMensagensRequest>
{
    public ListarMensagensRequestValidator()
    {
        RuleFor(r => r.Limite)
            .GreaterThanOrEqualTo(1).WithMessage("O limite precisa ser pelo menos 1.");

        RuleFor(r => r.Cursor)
            .Must(cursor => string.IsNullOrEmpty(cursor) || CursorDeNotificacoes.Decodificar(cursor) is not null)
            .WithMessage("Cursor inválido. Use o nextCursor devolvido pela página anterior.");
    }
}

/// <param name="LidaAte">A data da última mensagem que a pessoa leu, ou null.</param>
public sealed record MembroDaConversaResponse(
    Guid UserId, string Nome, string Nick, string? AvatarUrl, [property: JsonPropertyName("readUntil")] DateTimeOffset? LidaAte);

/// <param name="Tipo">Um dos valores de <see cref="TipoDaMensagem"/>.</param>
/// <param name="Texto">Vazio quando a mensagem foi apagada ou é só uma foto.</param>
public sealed record MensagemResponse(
    Guid Id,
    UsuarioDaTaberna Autor,
    string Tipo,
    string Texto,
    [property: JsonPropertyName("isDeleted")] bool Apagada,
    DateTimeOffset CriadaEm,
    [property: JsonPropertyName("image")] FotoDaMensagemResponse? Foto);

public sealed record FotoDaMensagemResponse(
    string Url, [property: JsonPropertyName("width")] int Largura, [property: JsonPropertyName("height")] int Altura);

/// <param name="Tipo">"direct" (dois amigos), "group" ou "campaign" (o chat da mesa).</param>
/// <param name="Nome">O nome do grupo ou da campanha; null na conversa de dois.</param>
/// <param name="NaoLidas">Mensagens de texto dos outros ainda não lidas.</param>
/// <param name="Nova">Um grupo em que a pessoa foi posta e que ela ainda não abriu.</param>
/// <param name="PodeEscrever">Na conversa de dois, só enquanto são amigos.</param>
public sealed record ConversaResponse(
    Guid Id,
    string Tipo,
    string? Nome,
    Guid? OwnerId,
    [property: JsonPropertyName("campaignId")] Guid? CampanhaId,
    IReadOnlyList<MembroDaConversaResponse> Membros,
    [property: JsonPropertyName("lastMessage")] MensagemResponse? UltimaMensagem,
    int NaoLidas,
    [property: JsonPropertyName("isNew")] bool Nova,
    [property: JsonPropertyName("canSend")] bool PodeEscrever,
    [property: JsonPropertyName("activityAt")] DateTimeOffset AtividadeEm);

/// <param name="ProximoCursor">Null na última página.</param>
public sealed record PaginaDeMensagensResponse(IReadOnlyList<MensagemResponse> Itens, string? ProximoCursor);
