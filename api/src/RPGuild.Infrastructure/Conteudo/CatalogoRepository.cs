using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Conteudo;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Conteudo;

public sealed class CatalogoRepository(AppDbContext db) : ICatalogoRepository
{
    // Filtro → condição sobre "dados" (parâmetro @f). A raridade vale para o texto, para as variantes de byVariant e,
    // com "varies", para os itens de raridade variável (o texto "varies" e todo byVariant).
    private static readonly Dictionary<string, string> CondicoesDosFiltros = new(StringComparer.Ordinal)
    {
        [FiltrosDoCatalogo.Level] = "dados->>'level' = @f",
        [FiltrosDoCatalogo.School] = "dados->>'school' = @f",
        [FiltrosDoCatalogo.Class] = "dados->'classes' @> jsonb_build_array(@f::text)",
        [FiltrosDoCatalogo.Kind] = "dados->>'kind' = @f",
        [FiltrosDoCatalogo.Rarity] =
            """
            (dados->>'rarity' = @f
             OR (jsonb_typeof(dados->'rarity') = 'object'
                 AND (@f = 'varies' OR EXISTS (SELECT 1 FROM jsonb_each_text(dados->'rarity'->'byVariant') v WHERE v.value = @f))))
            """,
        [FiltrosDoCatalogo.Cr] = "dados->>'cr' = @f",
        [FiltrosDoCatalogo.CreatureType] = "dados->>'creatureType' = @f",
        [FiltrosDoCatalogo.Category] = "dados->>'category' = @f",
    };

    // Filtro com outra condição num tipo: em feature, "class" é a classe dona (owner.class, inclusive das subclasses).
    private static readonly Dictionary<(string Tipo, string Filtro), string> CondicoesPorTipo = new()
    {
        [("feature", FiltrosDoCatalogo.Class)] = "dados->'owner'->>'class' = @f",
    };

    // Campos de filtro que a listagem devolve, por tipo (coluna → expressão). Os outros saem null.
    private static readonly Dictionary<string, (string Coluna, string Expressao)[]> CamposDosTipos = new(StringComparer.Ordinal)
    {
        ["spell"] = [("nivel", "(dados->>'level')::int"), ("escola", "dados->>'school'"), ("classes", "(dados->'classes')::text")],
        ["equipment"] = [("kind", "dados->>'kind'")],
        ["magicItem"] = [("raridade", "(dados->'rarity')::text")],
        ["monster"] = [("cr", "dados->>'cr'"), ("tipo_de_criatura", "dados->>'creatureType'")],
        ["feat"] = [("categoria", "dados->>'category'")],
        ["feature"] = [("classe_dona", "dados->'owner'->>'class'")],
    };

    private static readonly (string Coluna, string Tipo)[] ColunasDosCampos =
    [
        ("nivel", "int"), ("escola", "text"), ("classes", "text"), ("kind", "text"), ("raridade", "text"), ("cr", "text"),
        ("tipo_de_criatura", "text"), ("categoria", "text"), ("classe_dona", "text"),
    ];

    public async Task<IReadOnlyList<ItemDoCatalogoResponse>> ListarAsync(ConsultaDoCatalogo consulta, CancellationToken cancellationToken)
    {
        var campos = CamposDosTipos.GetValueOrDefault(consulta.Tipo, []).ToDictionary(c => c.Coluna, c => c.Expressao);
        var sql = new StringBuilder(
            $"""
            SELECT tipo, slug, origem, nome, versao, dados->>'originalName' AS nome_original,
                   CASE WHEN jsonb_typeof(dados->'summary') = 'string' THEN dados->>'summary' END AS resumo,
                   {string.Join(", ", ColunasDosCampos.Select(c => $"{campos.GetValueOrDefault(c.Coluna, $"NULL::{c.Tipo}")} AS {c.Coluna}"))}
            FROM system_content
            WHERE system_id = @sistema AND tipo = @tipo
            """);
        var parametros = new List<NpgsqlParameter> { new("sistema", consulta.SystemId), new("tipo", consulta.Tipo) };

        if (consulta.Origem is not null)
        {
            sql.Append(" AND origem = @origem");
            parametros.Add(new("origem", consulta.Origem));
        }

        if (consulta.Busca is not null)
        {
            // Sem acento e sem diferenciar maiúsculas, no nome em PT e no original. % e _ da busca valem como texto.
            sql.Append(" AND (unaccent(nome) ILIKE '%' || unaccent(@busca) || '%' OR unaccent(coalesce(dados->>'originalName', '')) ILIKE '%' || unaccent(@busca) || '%')");
            parametros.Add(new("busca", EscaparLike(consulta.Busca)));
        }

        var i = 0;
        foreach (var (nome, valor) in consulta.Filtros)
        {
            var parametro = $"f{i++}";
            var condicao = CondicoesPorTipo.GetValueOrDefault((consulta.Tipo, nome), CondicoesDosFiltros[nome]);
            sql.Append(" AND ").Append(condicao.Replace("@f", "@" + parametro, StringComparison.Ordinal));
            parametros.Add(new(parametro, valor));
        }

        sql.Append(" ORDER BY lower(unaccent(nome)), origem, slug");

        var linhas = await db.Database
            .SqlQueryRaw<LinhaDoCatalogo>(sql.ToString(), [.. parametros])
            .ToListAsync(cancellationToken);

        return [.. linhas.Select(l => new ItemDoCatalogoResponse(
            l.Tipo, l.Slug, l.Origem, l.Nome, l.NomeOriginal, l.Versao, l.Resumo,
            l.Nivel,
            l.Escola,
            l.Classes is null ? null : JsonSerializer.Deserialize<string[]>(l.Classes),
            l.Kind,
            l.Raridade is null ? null : Json(l.Raridade),
            l.Cr,
            l.TipoDeCriatura,
            l.Categoria,
            l.ClasseDona))];
    }

    public Task<ConteudoDoCatalogo?> BuscarAsync(int systemId, string tipo, string origem, string slug, CancellationToken cancellationToken) =>
        db.ConteudosDoSistema
            .AsNoTracking()
            .Where(c => c.SystemId == systemId && c.Tipo == tipo && c.Origem == origem && c.Slug == slug)
            .Select(c => new ConteudoDoCatalogo(c.Tipo, c.Slug, c.Origem, c.Nome, c.Versao, c.Dados))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<ConteudoDoCatalogo>> BuscarPorSlugsAsync(
        int systemId, IReadOnlyCollection<string> slugs, CancellationToken cancellationToken) =>
        await db.ConteudosDoSistema
            .AsNoTracking()
            .Where(c => c.SystemId == systemId && slugs.Contains(c.Slug))
            .Select(c => new ConteudoDoCatalogo(c.Tipo, c.Slug, c.Origem, c.Nome, c.Versao, c.Dados))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyDictionary<(string Tipo, string Origem), string>> HashesAsync(int systemId, CancellationToken cancellationToken)
    {
        var grupos = await db.Database
            .SqlQuery<HashDoGrupo>(
                $"""
                SELECT tipo, origem, md5(string_agg(slug || ':' || versao || ':' || md5(nome || dados::text), '|' ORDER BY slug)) AS hash
                FROM system_content
                WHERE system_id = {systemId}
                GROUP BY tipo, origem
                """)
            .ToListAsync(cancellationToken);

        return grupos.ToDictionary(g => (g.Tipo, g.Origem), g => g.Hash);
    }

    private static JsonElement Json(string texto)
    {
        using var documento = JsonDocument.Parse(texto);
        return documento.RootElement.Clone();
    }

    private static string EscaparLike(string texto) =>
        texto.Replace(@"\", @"\\", StringComparison.Ordinal)
            .Replace("%", @"\%", StringComparison.Ordinal)
            .Replace("_", @"\_", StringComparison.Ordinal);

    private sealed record LinhaDoCatalogo(
        string Tipo,
        string Slug,
        string Origem,
        string Nome,
        int Versao,
        string? NomeOriginal,
        string? Resumo,
        int? Nivel,
        string? Escola,
        string? Classes,
        string? Kind,
        string? Raridade,
        string? Cr,
        string? TipoDeCriatura,
        string? Categoria,
        string? ClasseDona);

    private sealed record HashDoGrupo(string Tipo, string Origem, string Hash);
}
