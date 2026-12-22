using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.MapasMentais;

/// <summary>
/// Os nós e as ligações de um mapa mental, e a mistura das mudanças de várias pessoas. Depois de cada mudança, todo nó
/// chega na raiz pelos pais e toda ligação tem as duas pontas.
/// </summary>
public sealed class ConteudoDoMapaMental
{
    public const string RaizId = "root";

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

    public static ConteudoDoMapaMental Novo(string textoDaRaiz) => new([new(RaizId, null, 0, textoDaRaiz)], []);

    public static ConteudoDoMapaMental Ler(string json)
    {
        var guardado = JsonSerializer.Deserialize<Guardado>(json)!;
        return new(guardado.Nos, guardado.Ligacoes);
    }

    public string ParaJson() => JsonSerializer.Serialize(new Guardado([.. _nos.Values], [.. _ligacoes.Values]), SemNulos);

    public bool Tem(string noId) => _nos.ContainsKey(noId);

    public IReadOnlyList<NoDoMapaMental> FilhosDaRaiz() =>
        [.. _nos.Values.Where(n => n.PaiId == RaizId).OrderBy(n => n.Ordem).ThenBy(n => n.Id, StringComparer.Ordinal)];

    /// <summary>
    /// Aplica a mudança e devolve o que mudou de verdade. O nó novo cujo pai outra pessoa já apagou não entra; o que já
    /// existia e foi movido para um pai apagado, ou que fecharia um ciclo (duas pessoas movendo ramos ao mesmo tempo),
    /// volta para o pai de antes. O front mistura do mesmo jeito (web/src/features/mapa-mental/conteudo.ts).
    /// </summary>
    public (List<NoDoMapaMental> Nos, List<LigacaoDoMapaMental> Ligacoes, List<string> Apagados) Mudar(
        IReadOnlyList<NoDoMapaMental> nos, IReadOnlyList<LigacaoDoMapaMental> ligacoes, IReadOnlyList<string> apagados)
    {
        var nosAntes = new Dictionary<string, NoDoMapaMental>(_nos);
        var ligacoesAntes = new Dictionary<string, LigacaoDoMapaMental>(_ligacoes);

        foreach (var no in nos)
        {
            _nos[no.Id] = no.Id == RaizId
                ? no with { PaiId = null, Ordem = 0, Lado = null }
                : no with { Lado = no.PaiId == RaizId ? no.Lado : null };
        }

        VoltarParaOPaiDeAntes(nos.Where(n => _nos[n.Id].PaiId is { } pai && !_nos.ContainsKey(pai)), nosAntes);
        if (nos.Any(n => EstaEmCiclo(n.Id)))
        {
            // O estado de antes não tinha ciclo: com os pais de antes, este também não tem.
            VoltarParaOPaiDeAntes(nos, nosAntes);
        }

        foreach (var ligacao in ligacoes)
        {
            _ligacoes[ligacao.Id] = ligacao;
        }

        foreach (var id in apagados.Where(id => id != RaizId))
        {
            _nos.Remove(id);
            _ligacoes.Remove(id);
        }

        TirarOsSoltos();

        // Os pedidos que não ficaram também entram: quem pediu precisa tirar da tela.
        var sumiram = nosAntes.Keys.Concat(nos.Select(n => n.Id)).Where(id => !_nos.ContainsKey(id))
            .Concat(ligacoesAntes.Keys.Concat(ligacoes.Select(l => l.Id)).Where(id => !_ligacoes.ContainsKey(id)))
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

    private void VoltarParaOPaiDeAntes(IEnumerable<NoDoMapaMental> nos, Dictionary<string, NoDoMapaMental> nosAntes)
    {
        foreach (var no in nos.ToList())
        {
            if (nosAntes.TryGetValue(no.Id, out var antes))
            {
                _nos[no.Id] = _nos[no.Id] with { PaiId = antes.PaiId, Ordem = antes.Ordem, Lado = antes.Lado };
            }
        }
    }

    private bool EstaEmCiclo(string id)
    {
        var vistos = new HashSet<string>();
        for (var atual = id; atual is not null && _nos.TryGetValue(atual, out var no); atual = no.PaiId)
        {
            if (!vistos.Add(atual))
            {
                return true;
            }
        }

        return false;
    }

    private void TirarOsSoltos()
    {
        var filhos = _nos.Values.Where(n => n.PaiId is not null).ToLookup(n => n.PaiId!, n => n.Id);
        var alcancados = new HashSet<string> { RaizId };
        var fila = new Queue<string>([RaizId]);
        while (fila.TryDequeue(out var id))
        {
            foreach (var filho in filhos[id].Where(alcancados.Add))
            {
                fila.Enqueue(filho);
            }
        }

        foreach (var id in _nos.Keys.Where(id => !alcancados.Contains(id)).ToList())
        {
            _nos.Remove(id);
        }

        foreach (var ligacao in _ligacoes.Values.Where(l => !_nos.ContainsKey(l.De) || !_nos.ContainsKey(l.Para)).ToList())
        {
            _ligacoes.Remove(ligacao.Id);
        }
    }

    private sealed record Guardado(
        [property: JsonPropertyName("nodes")] List<NoDoMapaMental> Nos,
        [property: JsonPropertyName("links")] List<LigacaoDoMapaMental> Ligacoes);
}
