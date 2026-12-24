using System.Text.Json;
using System.Text.Json.Serialization;
using FluentValidation;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Rolagens;
using RPGuild.Application.Sessoes;
using RPGuild.Application.Taberna;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

public sealed record AbrirConversaRequest(Guid UserId);

/// <param name="FotoPath">O path devolvido por POST /api/uploads/sign, com o tipo "group"; pode faltar.</param>
public sealed record CriarGrupoRequest(
    string Nome, IReadOnlyList<Guid> UserIds, [property: JsonPropertyName("imagePath")] string? FotoPath = null);

/// <param name="Path">Null tira a foto.</param>
public sealed record FotoDoGrupoRequest(string? Path);

public sealed record SilenciarRequest([property: JsonPropertyName("muted")] bool Silenciada);

public sealed record RenomearGrupoRequest(string Nome);

public sealed record AdicionarAoGrupoRequest(IReadOnlyList<Guid> UserIds);

/// <param name="Texto">Pode faltar quando há foto ou cartão. Um "@nick" de quem está na conversa menciona a pessoa.</param>
/// <param name="RespostaAId">A mensagem citada, da mesma conversa.</param>
public sealed record EnviarMensagemRequest(
    string? Texto = null,
    [property: JsonPropertyName("image")] FotoDaMensagemRequest? Foto = null,
    [property: JsonPropertyName("card")] CartaoRequest? Cartao = null,
    [property: JsonPropertyName("replyToId")] Guid? RespostaAId = null,
    [property: JsonPropertyName("poll")] EnqueteRequest? Enquete = null);

/// <param name="Tipo">Um dos valores de <see cref="TipoDoCartao"/>.</param>
public sealed record CartaoRequest(string Tipo, Guid Id);

/// <summary>
/// A votação do melhor dia, só no chat da campanha.
/// </summary>
/// <param name="Datas">ISO 8601 com fuso (Z ou ±hh:mm); são gravadas em UTC.</param>
public sealed record EnqueteRequest([property: JsonPropertyName("dates")] IReadOnlyList<string>? Datas)
{
    public const int MinimoDeDatas = 2;
    public const int MaximoDeDatas = 14;

    /// <summary>Em ordem e sem repetidas. Null se alguma não é uma data.</summary>
    public IReadOnlyList<DateTimeOffset>? EmOrdem()
    {
        var lidas = (Datas ?? []).Select(RegrasDeSessao.LerInstanteComFuso).ToList();
        return lidas.Contains(null) ? null : [.. lidas.Select(d => RegrasDeSessao.EmUtc(d!.Value)).Distinct().Order()];
    }
}

/// <param name="Opcao">A posição da data na votação, a partir do 0.</param>
/// <param name="Resposta">"yes", "maybe" ou "no"; null tira o voto.</param>
public sealed record VotarRequest(
    [property: JsonPropertyName("option")] int Opcao, [property: JsonPropertyName("answer")] string? Resposta);

public sealed record EncerrarEnqueteRequest([property: JsonPropertyName("closed")] bool Encerrada);

public sealed record EditarMensagemRequest(string? Texto);

/// <param name="Emoji">Null tira a reação.</param>
public sealed record ReagirRequest([property: JsonPropertyName("emoji")] string? Emoji);

public sealed record FixarRequest([property: JsonPropertyName("pinned")] bool Fixada);

/// <param name="Cursor">O <c>nextCursor</c> da página anterior.</param>
public sealed record BuscarMensagensRequest(string? Texto = null, string? Cursor = null)
{
    public const int TextoTamanhoMinimo = 2;
    public const int TextoTamanhoMaximo = 100;
}

/// <param name="Path">O path devolvido por POST /api/uploads/sign, com o tipo "message".</param>
public sealed record FotoDaMensagemRequest(
    string? Path, [property: JsonPropertyName("width")] int Largura, [property: JsonPropertyName("height")] int Altura);

/// <param name="MensagemId">A última mensagem que apareceu na tela; sem ela, tudo até agora.</param>
public sealed record LerConversaRequest([property: JsonPropertyName("messageId")] Guid? MensagemId = null);

/// <param name="Cursor">O <c>nextCursor</c> da página anterior; sem ele, começa das mais novas.</param>
/// <param name="Limite">Quantas por página: padrão 30, no máximo 50.</param>
/// <param name="Ate">Uma mensagem mais antiga: a página vai até ela, em vez de seguir o limite.</param>
public sealed record ListarMensagensRequest(string? Cursor = null, int? Limite = null, Guid? Ate = null)
{
    public const int LimitePadrao = 30;
    public const int LimiteMaximo = 50;

    /// <summary>Com <see cref="Ate"/>. Se não chegar nela, o cursor continua de onde parou.</summary>
    public const int LimiteAteUma = 500;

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
            .Must((r, texto) => r.Foto is not null || r.Cartao is not null || r.Enquete is not null || RegrasDaConversa.Limpar(texto).Length > 0).WithMessage("Escreva uma mensagem.")
            .Must(texto => RegrasDaConversa.Limpar(texto).Length <= MensagemDaConversa.TextoTamanhoMaximo)
            .WithMessage($"A mensagem pode ter até {MensagemDaConversa.TextoTamanhoMaximo} caracteres.");

        RuleFor(r => r.Cartao)
            .Must(cartao => cartao is null or { Tipo: TipoDoCartao.Rolagem or TipoDoCartao.Ficha or TipoDoCartao.Documento })
            .WithMessage("Dá para mandar uma rolagem, uma ficha ou um documento.")
            .Must((r, cartao) => cartao is null || r.Foto is null)
            .WithMessage("Mande a foto e o cartão em mensagens separadas.");

        RuleFor(r => r.Enquete)
            .Cascade(CascadeMode.Stop)
            .Must((r, enquete) => enquete is null || (r.Foto is null && r.Cartao is null))
            .WithMessage("Mande a votação numa mensagem separada.")
            .Must(enquete => enquete is null || enquete.EmOrdem() is not null)
            .WithMessage(RegrasDeSessao.FormatoComFuso)
            .Must(enquete => enquete is null || enquete.EmOrdem()!.Count is >= EnqueteRequest.MinimoDeDatas and <= EnqueteRequest.MaximoDeDatas)
            .WithMessage($"Escolha de {EnqueteRequest.MinimoDeDatas} a {EnqueteRequest.MaximoDeDatas} datas diferentes.");

        // De quem é o path, o serviço confere.
        RuleFor(r => r.Foto)
            .Must(foto => foto is null || (foto.Largura is > 0 and <= LadoMaximo && foto.Altura is > 0 and <= LadoMaximo))
            .WithMessage("O tamanho da foto é inválido.");
    }
}

public sealed class EditarMensagemRequestValidator : AbstractValidator<EditarMensagemRequest>
{
    // Se pode ficar vazia, depende da mensagem: o serviço confere.
    public EditarMensagemRequestValidator() => RuleFor(r => r.Texto)
        .Must(texto => RegrasDaConversa.Limpar(texto).Length <= MensagemDaConversa.TextoTamanhoMaximo)
        .WithMessage($"A mensagem pode ter até {MensagemDaConversa.TextoTamanhoMaximo} caracteres.");
}

public sealed class ReagirRequestValidator : AbstractValidator<ReagirRequest>
{
    public ReagirRequestValidator() => RuleFor(r => r.Emoji)
        .Must(emoji => emoji is null || EmojiDaReacao.EhValido(emoji)).WithMessage("Escolha um emoji.");
}

public sealed class VotarRequestValidator : AbstractValidator<VotarRequest>
{
    public VotarRequestValidator() => RuleFor(r => r.Resposta)
        .Must(resposta => resposta is null || VotoNaEnquete.EhValida(resposta)).WithMessage("Responda se você pode, talvez possa ou não pode.");
}

public sealed class BuscarMensagensRequestValidator : AbstractValidator<BuscarMensagensRequest>
{
    public BuscarMensagensRequestValidator()
    {
        RuleFor(r => r.Texto)
            .Must(texto => RegrasDaConversa.Limpar(texto).Length
                is >= BuscarMensagensRequest.TextoTamanhoMinimo and <= BuscarMensagensRequest.TextoTamanhoMaximo)
            .WithMessage($"Procure por um texto de {BuscarMensagensRequest.TextoTamanhoMinimo} a {BuscarMensagensRequest.TextoTamanhoMaximo} caracteres.");

        RuleFor(r => r.Cursor)
            .Must(cursor => string.IsNullOrEmpty(cursor) || CursorDeNotificacoes.Decodificar(cursor) is not null)
            .WithMessage("Cursor inválido. Use o nextCursor devolvido pela página anterior.");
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
/// <param name="Texto">Vazio quando a mensagem foi apagada ou é só uma foto ou um cartão.</param>
/// <param name="Citacao">Null também para quem entrou no grupo depois da mensagem citada.</param>
/// <param name="Mencionados">Os ids de quem o texto menciona.</param>
public sealed record MensagemResponse(
    Guid Id,
    UsuarioDaTaberna Autor,
    string Tipo,
    string Texto,
    [property: JsonPropertyName("isDeleted")] bool Apagada,
    DateTimeOffset CriadaEm,
    [property: JsonPropertyName("image")] FotoDaMensagemResponse? Foto,
    [property: JsonPropertyName("card")] CartaoResponse? Cartao,
    [property: JsonPropertyName("replyTo")] CitacaoResponse? Citacao,
    [property: JsonPropertyName("mentions")] IReadOnlyList<Guid> Mencionados,
    [property: JsonPropertyName("reactions")] IReadOnlyList<ReacaoResponse> Reacoes,
    [property: JsonPropertyName("editedAt")] DateTimeOffset? EditadaEm,
    [property: JsonPropertyName("pinnedAt")] DateTimeOffset? FixadaEm,
    [property: JsonPropertyName("poll")] EnqueteResponse? Enquete);

/// <param name="EncerradaEm">Null enquanto a votação está aberta.</param>
public sealed record EnqueteResponse(
    [property: JsonPropertyName("options")] IReadOnlyList<DataDaEnqueteResponse> Opcoes,
    [property: JsonPropertyName("closedAt")] DateTimeOffset? EncerradaEm);

/// <param name="Votos">Só de quem está na campanha agora.</param>
public sealed record DataDaEnqueteResponse(
    [property: JsonPropertyName("startsAt")] DateTimeOffset Inicio,
    [property: JsonPropertyName("votes")] IReadOnlyList<VotoResponse> Votos);

/// <param name="Resposta">"yes", "maybe" ou "no".</param>
public sealed record VotoResponse(Guid UserId, string Nome, [property: JsonPropertyName("answer")] string Resposta);

public sealed record ReacaoResponse(Guid UserId, string Nome, [property: JsonPropertyName("emoji")] string Emoji);

/// <param name="Texto">O começo do texto da mensagem citada, como está agora.</param>
/// <param name="TipoDoCartao">O tipo do cartão da mensagem citada, "poll" numa votação, ou null.</param>
public sealed record CitacaoResponse(
    Guid Id,
    UsuarioDaTaberna Autor,
    string Texto,
    [property: JsonPropertyName("hasImage")] bool TemFoto,
    [property: JsonPropertyName("cardType")] string? TipoDoCartao,
    [property: JsonPropertyName("isDeleted")] bool Apagada);

/// <param name="Nome">O nome da ficha, o título do documento ou a descrição da rolagem, da hora do envio.</param>
/// <param name="PodeAbrir">Se quem está vendo tem acesso à ficha ou ao documento agora.</param>
/// <param name="Rolagem">A rolagem como estava na hora do envio (o formato de <see cref="RolagemDoCartaoResponse"/>); null nos outros.</param>
public sealed record CartaoResponse(
    string Tipo,
    Guid Id,
    Guid CampanhaId,
    string Nome,
    [property: JsonPropertyName("canOpen")] bool PodeAbrir,
    JsonElement? Rolagem);

/// <summary>
/// O que a pessoa pode mandar como cartão nesta conversa.
/// </summary>
public sealed record ParaMandarResponse(
    [property: JsonPropertyName("rolls")] IReadOnlyList<RolagemResponse> Rolagens,
    [property: JsonPropertyName("campaigns")] IReadOnlyList<CampanhaParaMandarResponse> Campanhas);

public sealed record CampanhaParaMandarResponse(
    Guid Id,
    string Nome,
    [property: JsonPropertyName("sheets")] IReadOnlyList<ItemParaMandarResponse> Fichas,
    [property: JsonPropertyName("documents")] IReadOnlyList<ItemParaMandarResponse> Documentos);

public sealed record ItemParaMandarResponse(Guid Id, string Nome);

public sealed record FotoDaMensagemResponse(
    string Url, [property: JsonPropertyName("width")] int Largura, [property: JsonPropertyName("height")] int Altura);

/// <param name="Tipo">"direct" (dois amigos), "group" ou "campaign" (o chat da mesa).</param>
/// <param name="Nome">O nome do grupo ou da campanha; null na conversa de dois.</param>
/// <param name="NaoLidas">Mensagens de texto dos outros ainda não lidas.</param>
/// <param name="Nova">Um grupo em que a pessoa foi posta e que ela ainda não abriu.</param>
/// <param name="Mencionada">Alguma das não lidas menciona a pessoa.</param>
/// <param name="FotoUrl">A foto do grupo, ou null.</param>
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
    [property: JsonPropertyName("activityAt")] DateTimeOffset AtividadeEm,
    [property: JsonPropertyName("imageUrl")] string? FotoUrl,
    [property: JsonPropertyName("isMuted")] bool Silenciada,
    [property: JsonPropertyName("isMentioned")] bool Mencionada);

/// <param name="ProximoCursor">Null na última página.</param>
public sealed record PaginaDeMensagensResponse(IReadOnlyList<MensagemResponse> Itens, string? ProximoCursor);
