using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.MapasMentais;

/// <summary>
/// Os itens e as ligações de um mapa mental (um quadro livre), e a mistura das mudanças de várias pessoas. Depois de
/// cada mudança, toda ligação tem as duas pontas.
/// </summary>
public sealed class ConteudoDoMapaMental
{
    /// <summary>
    /// O card com o nome do mapa, que todo mapa novo traz. É um item como os outros: dá para mover e apagar.
    /// </summary>
    public const string RaizId = "root";

    /// <summary>
    /// O quadro livre. Sem formato: a árvore do Mind Elixir, convertida ao ler (<see cref="MapaMentalEmArvore"/>).
    /// </summary>
    private const int FormatoAtual = 2;

    private static readonly JsonSerializerOptions SemNulos = new() { DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull };

    private readonly Dictionary<string, NoDoMapaMental> _nos;
    private readonly Dictionary<string, LigacaoDoMapaMental> _ligacoes;

    private ConteudoDoMapaMental(IEnumerable<NoDoMapaMental> nos, IEnumerable<LigacaoDoMapaMental> ligacoes)
    {
        _nos = nos.ToDictionary(n => n.Id);
        _ligacoes = ligacoes.ToDictionary(l => l.Id);
    }

    public IReadOnlyCollection<NoDoMapaMental> Nos => _nos.Values;

    public IReadOnlyCollection<LigacaoDoMapaMental> Ligacoes => _ligacoes.Values;

    public static ConteudoDoMapaMental Novo(string textoDaRaiz) => new([new(RaizId, TiposDeNo.Card, 0, 0, 0, textoDaRaiz)], []);

    public static ConteudoDoMapaMental Ler(string json)
    {
        if (JsonSerializer.Deserialize<Formato>(json)!.Numero is null)
        {
            var (nos, ligacoes) = MapaMentalEmArvore.Converter(json);
            return new(nos, ligacoes);
        }

        var guardado = JsonSerializer.Deserialize<Guardado>(json)!;
        return new(guardado.Nos, guardado.Ligacoes);
    }

    public string ParaJson() =>
        JsonSerializer.Serialize(new Guardado(FormatoAtual, [.. _nos.Values], [.. _ligacoes.Values]), SemNulos);

    public bool Tem(string noId) => _nos.ContainsKey(noId);

    /// <summary>
    /// Os textos dos primeiros itens criados, para o cartão da lista.
    /// </summary>
    public IEnumerable<string> PrimeirosTextos() =>
        _nos.Values
            .Where(n => n.Id != RaizId && !string.IsNullOrWhiteSpace(n.Texto))
            .OrderBy(n => n.Ordem).ThenBy(n => n.Id, StringComparer.Ordinal)
            .Select(n => n.Texto);

    /// <summary>
    /// Aplica a mudança e devolve o que mudou de verdade: apagar um item apaga também as ligações dele, e a ligação que
    /// ficou sem uma das pontas não entra. O front mistura do mesmo jeito (web/src/features/mapa-mental/conteudo.ts).
    /// </summary>
    public (List<NoDoMapaMental> Nos, List<LigacaoDoMapaMental> Ligacoes, List<string> Apagados) Mudar(
        IReadOnlyList<NoDoMapaMental> nos, IReadOnlyList<LigacaoDoMapaMental> ligacoes, IReadOnlyList<string> apagados)
    {
        var antes = _nos.Keys.Concat(_ligacoes.Keys).ToList();

        foreach (var no in nos)
        {
            _nos[no.Id] = no;
        }

        foreach (var ligacao in ligacoes)
        {
            _ligacoes[ligacao.Id] = ligacao;
        }

        foreach (var id in apagados)
        {
            _nos.Remove(id);
            _ligacoes.Remove(id);
        }

        foreach (var ligacao in _ligacoes.Values.Where(l => !_nos.ContainsKey(l.De) || !_nos.ContainsKey(l.Para)).ToList())
        {
            _ligacoes.Remove(ligacao.Id);
        }

        // Os pedidos que não ficaram também entram: quem pediu precisa tirar da tela.
        var sumiram = antes.Concat(nos.Select(n => n.Id)).Concat(ligacoes.Select(l => l.Id))
            .Where(id => !_nos.ContainsKey(id) && !_ligacoes.ContainsKey(id))
            .Distinct();
        return (
            [.. nos.Select(n => n.Id).Distinct().Where(_nos.ContainsKey).Select(id => _nos[id])],
            [.. ligacoes.Select(l => l.Id).Distinct().Where(_ligacoes.ContainsKey).Select(id => _ligacoes[id])],
            [.. sumiram]);
    }

    /// <summary>
    /// Deixa o mapa como o outro conteúdo (uma versão antiga) e devolve o que mudou.
    /// </summary>
    public (List<NoDoMapaMental> Nos, List<LigacaoDoMapaMental> Ligacoes, List<string> Apagados) VoltarPara(ConteudoDoMapaMental outro) =>
        Mudar(
            [.. outro.Nos],
            [.. outro.Ligacoes],
            [.. _nos.Keys.Where(id => !outro._nos.ContainsKey(id)), .. _ligacoes.Keys.Where(id => !outro._ligacoes.ContainsKey(id))]);

    private sealed record Formato([property: JsonPropertyName("format")] int? Numero);

    private sealed record Guardado(
        [property: JsonPropertyName("format")] int Formato,
        [property: JsonPropertyName("nodes")] List<NoDoMapaMental> Nos,
        [property: JsonPropertyName("links")] List<LigacaoDoMapaMental> Ligacoes);
}
