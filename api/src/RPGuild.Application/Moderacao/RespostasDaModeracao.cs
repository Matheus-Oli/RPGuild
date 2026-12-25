using System.Text.Json;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Oficina;
using RPGuild.Application.Taberna;
using RPGuild.Application.Uploads;
using RPGuild.Domain.Moderacao;

namespace RPGuild.Application.Moderacao;

/// <summary>
/// Monta as respostas que o administrador e o autor recebem.
/// </summary>
public sealed class RespostasDaModeracao(ISistemasRepository sistemas, IStorageService storage)
{
    public async Task<List<CriacaoDenunciadaResponse>> DenunciadasAsync(
        IReadOnlyList<CriacaoDenunciada> criacoes, CancellationToken cancellationToken)
    {
        var slugs = await SlugsAsync(cancellationToken);
        return
        [
            .. criacoes.Select(c => new CriacaoDenunciadaResponse(
                c.Item.Id,
                slugs[c.Item.SystemId],
                c.Item.Tipo,
                c.Item.Nome,
                Json(c.Item.Payload),
                c.Item.Publica,
                Pessoa(c.Autor),
                [.. c.Denuncias.Select(d => new DenunciaResponse(d.Denuncia.Motivo, d.Denuncia.Texto, Pessoa(d.Quem), d.Denuncia.CreatedAt))])),
        ];
    }

    public async Task<List<DecisaoResponse>> DecisoesAsync(IReadOnlyList<DecisaoGuardada> decisoes, CancellationToken cancellationToken)
    {
        var slugs = await SlugsAsync(cancellationToken);
        return [.. decisoes.Select(d => Decisao(d.Decisao, d.Autor, slugs))];
    }

    private DecisaoResponse Decisao(DecisaoDaModeracao d, PessoaDaLista? autor, Dictionary<int, string> slugs) => new(
        d.Id,
        slugs[d.SystemId],
        d.Tipo,
        d.Nome,
        Json(d.Payload),
        d.Acao,
        d.Motivo,
        d.Comentario,
        autor is null ? null : Pessoa(autor),
        d.CreatedAt,
        d.Contestacao is null
            ? null
            : new ContestacaoResponse(d.Contestacao, d.ContestadaEm!.Value, d.ContestacaoAceita, d.RespostaDaContestacao, d.RespondidaEm));

    private async Task<Dictionary<int, string>> SlugsAsync(CancellationToken cancellationToken) =>
        (await sistemas.ListarAsync(cancellationToken)).ToDictionary(s => s.Id, s => s.Slug);

    private AutorDoItemResponse Pessoa(PessoaDaLista p) =>
        new(p.Nome, p.Nick, p.AvatarPath is null ? null : storage.ObterUrlPublica(p.AvatarPath));

    private static JsonElement Json(string payload)
    {
        using var dados = JsonDocument.Parse(payload);
        return dados.RootElement.Clone();
    }
}
