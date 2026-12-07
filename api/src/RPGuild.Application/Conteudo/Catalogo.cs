using System.Collections.Concurrent;
using System.Collections.Frozen;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using FluentValidation;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;

namespace RPGuild.Application.Conteudo;

// Os requests do catálogo usam os nomes do contrato (que são os campos do seed): no glossário, "Origem" é "source".

/// <summary>
/// Query da listagem. <see cref="Type"/> é obrigatório; os filtros só valem no tipo deles (<see cref="FiltrosDoCatalogo"/>).
/// </summary>
public sealed record ListarConteudoRequest(
    string? Type = null,
    string? Origin = null,
    string? Q = null,
    int? Level = null,
    string? School = null,
    string? Class = null,
    string? Kind = null,
    string? Rarity = null,
    string? Cr = null,
    string? CreatureType = null,
    string? Category = null)
{
    public const int BuscaTamanhoMinimo = 2;
}

public sealed record ReferenciaDeConteudo(string? Type, string? Slug, string? Origin);

public sealed record LoteDeConteudoRequest(IReadOnlyList<ReferenciaDeConteudo>? Refs)
{
    public const int Maximo = 500;
}

/// <summary>
/// Registro leve da listagem. Os campos de filtro só vêm no tipo deles (spell: level, school, classes; equipment: kind;
/// magicItem: rarity; monster: cr, creatureType; feat: category; feature: ownerClass).
/// </summary>
/// <param name="Resumo"><c>data.summary</c>, ou null.</param>
/// <param name="Raridade">Como no seed: texto (<c>rare</c>, <c>varies</c>…) ou <c>{byVariant}</c>.</param>
public sealed record ItemDoCatalogoResponse(
    string Tipo,
    string Slug,
    [property: JsonPropertyName("origin")] string Origem,
    string Nome,
    string? NomeOriginal,
    int Versao,
    string? Resumo,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Nivel = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Escola = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] IReadOnlyList<string>? Classes = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Kind = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] JsonElement? Raridade = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Cr = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? TipoDeCriatura = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Categoria = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? ClasseDona = null);

/// <summary>
/// Registro completo: <see cref="Dados"/> é o <c>data</c> do seed, inteiro.
/// </summary>
public sealed record ConteudoResponse(
    string Tipo,
    string Slug,
    [property: JsonPropertyName("origin")] string Origem,
    string Nome,
    int Versao,
    [property: JsonPropertyName("data")] JsonElement Dados);

public sealed record LoteDeConteudoResponse(IReadOnlyList<ConteudoResponse> Itens, IReadOnlyList<ReferenciaDeConteudo> NaoEncontrados);

/// <summary>
/// Resposta com ETag. <see cref="Valor"/> null: o cliente já tem esta versão (304).
/// </summary>
public sealed record RespostaComEtag<T>(string Etag, T? Valor)
    where T : class;

public static class FiltrosDoCatalogo
{
    public const string Level = "level";
    public const string School = "school";
    public const string Class = "class";
    public const string Kind = "kind";
    public const string Rarity = "rarity";
    public const string Cr = "cr";
    public const string CreatureType = "creatureType";
    public const string Category = "category";

    /// <summary>
    /// Filtros de cada tipo, lidos de <c>data</c>. Filtro fora do tipo é 400.
    /// </summary>
    public static readonly FrozenDictionary<string, string[]> PorTipo = new Dictionary<string, string[]>
    {
        ["spell"] = [Level, School, Class],
        ["equipment"] = [Kind],
        ["magicItem"] = [Rarity],
        ["monster"] = [Cr, CreatureType],
        ["feat"] = [Category],
        ["feature"] = [Class],
    }.ToFrozenDictionary(StringComparer.Ordinal);

    /// <summary>
    /// Os filtros preenchidos, com o nome do contrato.
    /// </summary>
    public static IReadOnlyList<(string Nome, string Valor)> Informados(ListarConteudoRequest request) =>
    [
        .. new (string Nome, string? Valor)[]
        {
            (Level, request.Level?.ToString(CultureInfo.InvariantCulture)),
            (School, request.School),
            (Class, request.Class),
            (Kind, request.Kind),
            (Rarity, request.Rarity),
            (Cr, request.Cr),
            (CreatureType, request.CreatureType),
            (Category, request.Category),
        }
        .Where(f => !string.IsNullOrWhiteSpace(f.Valor))
        .Select(f => (f.Nome, f.Valor!.Trim())),
    ];

    public static bool Pertence(string tipo, string filtro) => PorTipo.TryGetValue(tipo, out var filtros) && filtros.Contains(filtro);
}

public sealed class ListarConteudoRequestValidator : AbstractValidator<ListarConteudoRequest>
{
    public ListarConteudoRequestValidator()
    {
        RuleFor(r => r.Type)
            .Must(tipo => tipo is not null && ValidadorDoSeed.Tipos.Contains(tipo))
            .WithMessage("Informe um type válido (spell, monster, equipment…).");

        RuleFor(r => r.Origin)
            .Must(origem => origem is null || ValidadorDoSeed.Origens.Contains(origem))
            .WithMessage("origin precisa ser 2024 ou legacy.");

        RuleFor(r => r.Q)
            .Must(q => q is null || q.Trim().Length >= ListarConteudoRequest.BuscaTamanhoMinimo)
            .WithMessage($"A busca precisa ter pelo menos {ListarConteudoRequest.BuscaTamanhoMinimo} caracteres.");

        RuleFor(r => r)
            .Custom((request, contexto) =>
            {
                if (request.Type is null || !ValidadorDoSeed.Tipos.Contains(request.Type))
                {
                    return;
                }

                foreach (var (nome, _) in FiltrosDoCatalogo.Informados(request).Where(f => !FiltrosDoCatalogo.Pertence(request.Type, f.Nome)))
                {
                    contexto.AddFailure(char.ToUpperInvariant(nome[0]) + nome[1..], $"O filtro {nome} não vale para o tipo {request.Type}.");
                }
            });
    }
}

public sealed class LoteDeConteudoRequestValidator : AbstractValidator<LoteDeConteudoRequest>
{
    public LoteDeConteudoRequestValidator()
    {
        RuleFor(r => r.Refs)
            .NotNull().WithMessage("Informe refs.")
            .Must(refs => refs is null || refs.Count <= LoteDeConteudoRequest.Maximo)
            .WithMessage($"O lote aceita no máximo {LoteDeConteudoRequest.Maximo} refs.");

        RuleForEach(r => r.Refs).ChildRules(referencia =>
        {
            referencia.RuleFor(r => r.Type)
                .Must(tipo => tipo is not null && ValidadorDoSeed.Tipos.Contains(tipo))
                .WithMessage("Informe um type válido.");
            referencia.RuleFor(r => r.Origin)
                .Must(origem => origem is not null && ValidadorDoSeed.Origens.Contains(origem))
                .WithMessage("origin precisa ser 2024 ou legacy.");
            referencia.RuleFor(r => r.Slug).NotEmpty().WithMessage("Informe o slug.");
        });
    }
}

public static class ErrosDoCatalogo
{
    public static readonly Erro SistemaNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Sistema não encontrado", "O sistema não existe.");

    public static readonly Erro ConteudoNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Conteúdo não encontrado", "Não há registro com esse tipo, origem e slug.");

    public static readonly Erro TipoInvalido = new(
        TipoErro.Validacao, "Tipo inválido", "O tipo não é um dos tipos do conteúdo (spell, monster, equipment…).");

    public static readonly Erro OrigemInvalida = new(
        TipoErro.Validacao, "Origem inválida", "A origem precisa ser 2024 ou legacy.");
}

/// <param name="Busca">Já sem espaços nas pontas; null sem busca.</param>
public sealed record ConsultaDoCatalogo(int SystemId, string Tipo, string? Origem, string? Busca, IReadOnlyList<(string Nome, string Valor)> Filtros);

/// <summary>
/// Uma linha de <c>system_content</c> para o catálogo. <see cref="Dados"/> é o JSON de <c>data</c>.
/// </summary>
public sealed record ConteudoDoCatalogo(string Tipo, string Slug, string Origem, string Nome, int Versao, string Dados);

public interface ICatalogoRepository
{
    /// <summary>
    /// Registros leves, ordenados pelo nome sem acento.
    /// </summary>
    Task<IReadOnlyList<ItemDoCatalogoResponse>> ListarAsync(ConsultaDoCatalogo consulta, CancellationToken cancellationToken);

    Task<ConteudoDoCatalogo?> BuscarAsync(int systemId, string tipo, string origem, string slug, CancellationToken cancellationToken);

    /// <summary>
    /// Os registros com esses slugs (de qualquer tipo e origem); quem filtra pela referência exata é o chamador.
    /// </summary>
    Task<IReadOnlyList<ConteudoDoCatalogo>> BuscarPorSlugsAsync(int systemId, IReadOnlyCollection<string> slugs, CancellationToken cancellationToken);

    /// <summary>
    /// Hash do conteúdo de cada (tipo, origem) do sistema: muda quando muda um slug, uma versão, um nome ou um <c>data</c>.
    /// </summary>
    Task<IReadOnlyDictionary<(string Tipo, string Origem), string>> HashesAsync(int systemId, CancellationToken cancellationToken);
}

/// <summary>
/// Os hashes de cada (tipo, origem), guardados em memória: o conteúdo só muda com a carga do seed, na subida da API.
/// A carga limpa o cache, e a próxima consulta recalcula.
/// </summary>
public sealed class VersoesDoCatalogo
{
    private readonly ConcurrentDictionary<int, IReadOnlyDictionary<(string Tipo, string Origem), string>> porSistema = new();
    private readonly SemaphoreSlim trava = new(1, 1);

    public async Task<IReadOnlyDictionary<(string Tipo, string Origem), string>> HashesAsync(
        int systemId, ICatalogoRepository repositorio, CancellationToken cancellationToken)
    {
        if (porSistema.TryGetValue(systemId, out var hashes))
        {
            return hashes;
        }

        await trava.WaitAsync(cancellationToken);
        try
        {
            if (!porSistema.TryGetValue(systemId, out hashes))
            {
                hashes = await repositorio.HashesAsync(systemId, cancellationToken);
                porSistema[systemId] = hashes;
            }

            return hashes;
        }
        finally
        {
            trava.Release();
        }
    }

    public void Limpar() => porSistema.Clear();
}

/// <summary>
/// Catálogo do conteúdo (SRD, público para qualquer usuário autenticado): listagem leve, detalhe e lote, todos com ETag.
/// </summary>
public sealed class CatalogoService(ISistemasRepository sistemas, ICatalogoRepository repositorio, VersoesDoCatalogo versoes)
{
    // Sobe quando o formato das respostas mudar, para a ETag antiga não valer mais.
    private const string VersaoDoFormato = "1";

    public async Task<Resultado<RespostaComEtag<IReadOnlyList<ItemDoCatalogoResponse>>>> ListarAsync(
        string sistema, ListarConteudoRequest request, IReadOnlySet<string> etagsDoCliente, CancellationToken cancellationToken)
    {
        var systemId = await SystemIdAsync(sistema, cancellationToken);
        if (systemId is null)
        {
            return ErrosDoCatalogo.SistemaNaoEncontrado;
        }

        var tipo = request.Type!;
        string[] origens = request.Origin is null ? [.. ValidadorDoSeed.Origens.Order(StringComparer.Ordinal)] : [request.Origin];
        var hashes = await versoes.HashesAsync(systemId.Value, repositorio, cancellationToken);
        var etag = Etag(["list", tipo, .. origens.Select(o => $"{o}:{hashes.GetValueOrDefault((tipo, o), "-")}")]);
        if (Corresponde(etagsDoCliente, etag))
        {
            return new RespostaComEtag<IReadOnlyList<ItemDoCatalogoResponse>>(etag, null);
        }

        var consulta = new ConsultaDoCatalogo(
            systemId.Value, tipo, request.Origin, request.Q?.Trim(), FiltrosDoCatalogo.Informados(request));
        return new RespostaComEtag<IReadOnlyList<ItemDoCatalogoResponse>>(etag, await repositorio.ListarAsync(consulta, cancellationToken));
    }

    public async Task<Resultado<RespostaComEtag<ConteudoResponse>>> DetalheAsync(
        string sistema, string tipo, string origem, string slug, IReadOnlySet<string> etagsDoCliente, CancellationToken cancellationToken)
    {
        if (!ValidadorDoSeed.Tipos.Contains(tipo))
        {
            return ErrosDoCatalogo.TipoInvalido;
        }

        if (!ValidadorDoSeed.Origens.Contains(origem))
        {
            return ErrosDoCatalogo.OrigemInvalida;
        }

        var systemId = await SystemIdAsync(sistema, cancellationToken);
        if (systemId is null)
        {
            return ErrosDoCatalogo.SistemaNaoEncontrado;
        }

        // Sem o grupo, o registro não existe: 404 mesmo com If-None-Match.
        var hashes = await versoes.HashesAsync(systemId.Value, repositorio, cancellationToken);
        if (!hashes.TryGetValue((tipo, origem), out var hash))
        {
            return ErrosDoCatalogo.ConteudoNaoEncontrado;
        }

        // A ETag é a do grupo: se ela bate, o registro que o cliente tem continua igual.
        var etag = Etag(["item", tipo, origem, slug, hash]);
        if (Corresponde(etagsDoCliente, etag))
        {
            return new RespostaComEtag<ConteudoResponse>(etag, null);
        }

        var conteudo = await repositorio.BuscarAsync(systemId.Value, tipo, origem, slug, cancellationToken);
        return conteudo is null ? ErrosDoCatalogo.ConteudoNaoEncontrado : new RespostaComEtag<ConteudoResponse>(etag, Completo(conteudo));
    }

    public async Task<Resultado<RespostaComEtag<LoteDeConteudoResponse>>> LoteAsync(
        string sistema, LoteDeConteudoRequest request, IReadOnlySet<string> etagsDoCliente, CancellationToken cancellationToken)
    {
        var systemId = await SystemIdAsync(sistema, cancellationToken);
        if (systemId is null)
        {
            return ErrosDoCatalogo.SistemaNaoEncontrado;
        }

        // Referências repetidas contam uma vez só, na ordem em que apareceram.
        var referencias = request.Refs!
            .Select(r => new ReferenciaDeConteudo(r.Type, r.Slug!.Trim(), r.Origin))
            .Distinct()
            .ToList();

        var hashes = await versoes.HashesAsync(systemId.Value, repositorio, cancellationToken);
        var etag = Etag(
        [
            "batch",
            .. referencias.Select(r => $"{r.Type}/{r.Origin}/{r.Slug}").Order(StringComparer.Ordinal),
            .. referencias.Select(r => (r.Type!, r.Origin!)).Distinct().Order()
                .Select(g => $"{g.Item1}/{g.Item2}:{hashes.GetValueOrDefault(g, "-")}"),
        ]);
        if (Corresponde(etagsDoCliente, etag))
        {
            return new RespostaComEtag<LoteDeConteudoResponse>(etag, null);
        }

        var achados = referencias.Count == 0
            ? []
            : (await repositorio.BuscarPorSlugsAsync(systemId.Value, [.. referencias.Select(r => r.Slug!).Distinct()], cancellationToken))
                .ToDictionary(c => (c.Tipo, c.Origem, c.Slug));

        var itens = new List<ConteudoResponse>();
        var naoEncontrados = new List<ReferenciaDeConteudo>();
        foreach (var referencia in referencias)
        {
            if (achados.TryGetValue((referencia.Type!, referencia.Origin!, referencia.Slug!), out var conteudo))
            {
                itens.Add(Completo(conteudo));
            }
            else
            {
                naoEncontrados.Add(referencia);
            }
        }

        return new RespostaComEtag<LoteDeConteudoResponse>(etag, new LoteDeConteudoResponse(itens, naoEncontrados));
    }

    private async Task<int?> SystemIdAsync(string sistema, CancellationToken cancellationToken) =>
        (await sistemas.BuscarPorSlugAsync(sistema, cancellationToken))?.Id;

    private static ConteudoResponse Completo(ConteudoDoCatalogo conteudo)
    {
        using var dados = JsonDocument.Parse(conteudo.Dados);
        return new ConteudoResponse(conteudo.Tipo, conteudo.Slug, conteudo.Origem, conteudo.Nome, conteudo.Versao, dados.RootElement.Clone());
    }

    private static bool Corresponde(IReadOnlySet<string> etagsDoCliente, string etag) =>
        etagsDoCliente.Contains("*") || etagsDoCliente.Contains(etag);

    private static string Etag(IEnumerable<string> partes)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(string.Join('\n', partes.Prepend(VersaoDoFormato))));
        return $"\"{Convert.ToHexStringLower(hash)[..32]}\"";
    }
}
