using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Campanhas;
using RPGuild.Application.Comum;

namespace RPGuild.Application.Campanhas;

/// <summary>
/// Os tipos de atividade como ficam gravados em campaign_activities.tipo. Só ações públicas da mesa.
/// </summary>
public static class TiposDeAtividade
{
    /// <summary>dados: {sessionId, title, start}.</summary>
    public const string SessaoMarcada = "session_scheduled";

    /// <summary>dados: {sessionId, title, previousStart, start}.</summary>
    public const string SessaoRemarcada = "session_rescheduled";

    /// <summary>dados: {sessionId, title, start}.</summary>
    public const string SessaoCancelada = "session_canceled";

    /// <summary>dados: {documentId, title}. Quando o documento fica público pela primeira vez.</summary>
    public const string DocumentoPublicado = "document_published";
}

public interface IAtividadeRepository
{
    Task AdicionarAsync(AtividadeDaCampanha atividade, CancellationToken cancellationToken);

    /// <summary>
    /// As últimas da campanha, da mais nova para a mais antiga, com o avatar de agora de quem fez.
    /// </summary>
    Task<IReadOnlyList<AtividadeGuardada>> UltimasAsync(Guid campanhaId, int limite, CancellationToken cancellationToken);
}

/// <param name="UserId">Quem fez; null se a pessoa excluiu a conta.</param>
/// <param name="AvatarPath">O avatar de agora de quem fez (o nome e o nick vêm do snapshot, em Dados).</param>
public sealed record AtividadeGuardada(Guid Id, string Tipo, Guid? UserId, string? AvatarPath, string Dados, DateTimeOffset CriadaEm);

/// <summary>
/// O autor como em <see cref="PessoaDaCampanhaResponse"/>, mas com <c>userId</c> null quando a pessoa excluiu a conta.
/// </summary>
public sealed record AutorDaAtividadeResponse(Guid? UserId, string Nome, string Nick, string? AvatarUrl);

/// <param name="Autor">Nome e nick de quando aconteceu; o avatar é o de agora.</param>
/// <param name="Dados">Os nomes e valores de quando aconteceu, sem o autor.</param>
public sealed record AtividadeResponse(Guid Id, string Tipo, AutorDaAtividadeResponse Autor, JsonElement Dados, DateTimeOffset CriadaEm);

/// <summary>
/// Atividade recente da campanha: grava (na transação de quem chama) e lê as últimas. O autor vai no snapshot dos dados,
/// em <c>author: {name, nick}</c>.
/// </summary>
public sealed class AtividadesDaCampanha(IAtividadeRepository atividades, IStorageService storage, TimeProvider relogio)
{
    public const int Ultimas = 10;

    private const string CampoAutor = "author";

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = GlossarioDoContrato.Instancia };

    /// <summary>
    /// Adiciona sem salvar: entra no SaveChanges (e na transação) da ação.
    /// </summary>
    public async Task RegistrarAsync(Guid campanhaId, PessoaGuardada autor, string tipo, object dados, CancellationToken cancellationToken)
    {
        var objeto = JsonSerializer.SerializeToNode(dados, Json)!.AsObject();
        objeto[CampoAutor] = new JsonObject { ["name"] = autor.Nome, ["nick"] = autor.Nick };
        await atividades.AdicionarAsync(
            AtividadeDaCampanha.Criar(campanhaId, autor.Id, tipo, objeto.ToJsonString(Json), relogio.GetUtcNow()), cancellationToken);
    }

    public async Task<IReadOnlyList<AtividadeResponse>> UltimasAsync(Guid campanhaId, CancellationToken cancellationToken) =>
    [
        .. (await atividades.UltimasAsync(campanhaId, Ultimas, cancellationToken)).Select(Resposta),
    ];

    private AtividadeResponse Resposta(AtividadeGuardada atividade)
    {
        var dados = JsonNode.Parse(atividade.Dados)!.AsObject();
        var autor = dados[CampoAutor];
        dados.Remove(CampoAutor);
        return new AtividadeResponse(
            atividade.Id,
            atividade.Tipo,
            new AutorDaAtividadeResponse(
                atividade.UserId,
                autor?["name"]?.GetValue<string>() ?? string.Empty,
                autor?["nick"]?.GetValue<string>() ?? string.Empty,
                atividade.AvatarPath is null ? null : storage.ObterUrlPublica(atividade.AvatarPath)),
            JsonSerializer.SerializeToElement(dados, Json),
            atividade.CriadaEm);
    }
}
