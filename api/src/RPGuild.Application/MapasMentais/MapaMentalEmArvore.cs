using System.Text.Json;
using System.Text.Json.Serialization;

namespace RPGuild.Application.MapasMentais;

/// <summary>
/// O formato antigo do conteúdo (até 22/12/2026): uma árvore, com o lugar de cada item calculado na tela. Vira o quadro
/// livre com o mesmo desenho: a raiz no meio, os ramos dos dois lados, e uma ligação sem seta no lugar de cada
/// "filho de". Os mapas e as versões antigas são convertidos ao ler, e o resultado é sempre o mesmo até alguém editar.
/// </summary>
internal static class MapaMentalEmArvore
{
    private const double LarguraMaxima = 320;
    private const double LarguraMinima = 60;
    private const double LarguraDaLetra = 9;
    private const double AlturaDaLinha = 25;
    private const double FolgaDosLados = 36;
    private const double FolgaDeCima = 18;
    private const double LarguraDaImagem = 180;
    private const double AlturaDaImagem = 140;
    private const double AlturaDosSelos = 23;
    private const double EntreColunas = 80;
    private const double EntreIrmaos = 22;

    /// <summary>
    /// As cores das linhas dos ramos que saem da raiz, na ordem em que o mapa antigo as usava.
    /// </summary>
    private static readonly string[] CoresDosRamos = ["azul", "terracota", "verde", "ouro", "vinho"];

    public static (List<NoDoMapaMental> Nos, List<LigacaoDoMapaMental> Ligacoes) Converter(string json)
    {
        var guardado = JsonSerializer.Deserialize<Guardado>(json)!;
        var filhos = guardado.Nos.Where(n => n.PaiId is not null)
            .OrderBy(n => n.Ordem).ThenBy(n => n.Id, StringComparer.Ordinal)
            .ToLookup(n => n.PaiId!);
        var raiz = guardado.Nos.Single(n => n.PaiId is null);

        var esquerda = new List<Ramo>();
        var direita = new List<Ramo>();
        foreach (var no in filhos[raiz.Id])
        {
            var aEsquerda = no.Lado is { } lado ? lado == 0 : esquerda.Count < direita.Count;
            (aEsquerda ? esquerda : direita).Add(Ramo.De(no, filhos, CoresDosRamos[(esquerda.Count + direita.Count) % CoresDosRamos.Length]));
        }

        var centro = Ramo.De(raiz, Enumerable.Empty<NoAntigo>().ToLookup(n => n.Id), null);
        var nos = new List<NoDoMapaMental> { centro.Item(-centro.Largura / 2, -centro.Altura / 2, 0) };
        var ligacoes = new List<LigacaoDoMapaMental>();
        Espalhar(direita, raiz.Id, centro.Largura / 2, 0, 1);
        Espalhar(esquerda, raiz.Id, -centro.Largura / 2, 0, -1);

        ligacoes.AddRange(guardado.Ligacoes.Select(l => new LigacaoDoMapaMental(l.Id, l.De, l.Para, l.Rotulo, l.NosDoisSentidos)));

        // Primeiro os itens perto da raiz: são os que aparecem no cartão da lista.
        var ordem = 0;
        return ([.. nos.OrderBy(n => n.Ordem).Select(n => n with { Ordem = ordem++ })], ligacoes);

        // Uma coluna de irmãos, centrada na altura do pai. A borda é a do pai, do lado em que o ramo cresce.
        void Espalhar(List<Ramo> irmaos, string paiId, double borda, double meio, int sentido, int nivel = 1)
        {
            var y = meio - (Ramo.AlturaDe(irmaos) / 2);
            foreach (var ramo in irmaos)
            {
                var perto = borda + (sentido * EntreColunas);
                var centroDoRamo = y + (ramo.AlturaTotal / 2);
                nos.Add(ramo.Item(sentido > 0 ? perto : perto - ramo.Largura, centroDoRamo - (ramo.Altura / 2), nivel));
                ligacoes.Add(new($"r-{ramo.No.Id}", paiId, ramo.No.Id, string.Empty, SemSeta: true, Cor: ramo.CorDaLinha));
                Espalhar(ramo.Filhos, ramo.No.Id, perto + (sentido * ramo.Largura), centroDoRamo, sentido, nivel + 1);
                y += ramo.AlturaTotal + EntreIrmaos;
            }
        }
    }

    private sealed record Ramo(NoAntigo No, double Largura, double Altura, double AlturaTotal, List<Ramo> Filhos, string? CorDaLinha)
    {
        // O tamanho é uma estimativa folgada: na tela, o card cresce para baixo se o texto precisar.
        public static Ramo De(NoAntigo no, ILookup<string, NoAntigo> filhos, string? cor)
        {
            var linhas = no.Texto.Split('\n');
            var largura = Math.Clamp((linhas.Max(l => l.Length) * LarguraDaLetra) + FolgaDosLados, LarguraMinima, LarguraMaxima);
            if (no.Imagem is not null)
            {
                largura = Math.Max(largura, LarguraDaImagem + FolgaDosLados);
            }

            var porLinha = (largura - FolgaDosLados) / LarguraDaLetra;
            var altura = (linhas.Sum(l => Math.Max(1, Math.Ceiling(l.Length / porLinha))) * AlturaDaLinha) + FolgaDeCima
                + (no.Imagem is null ? 0 : AlturaDaImagem)
                + (no.Nota is null && no.Link is null ? 0 : AlturaDosSelos);
            var ramos = filhos[no.Id].Select(f => De(f, filhos, cor)).ToList();
            return new(no, Math.Round(largura), altura, Math.Max(altura, AlturaDe(ramos)), ramos, cor);
        }

        public static double AlturaDe(List<Ramo> ramos) =>
            ramos.Sum(r => r.AlturaTotal) + (EntreIrmaos * Math.Max(0, ramos.Count - 1));

        public NoDoMapaMental Item(double x, double y, double nivel) =>
            new(No.Id, TiposDeNo.Card, Math.Round(x), Math.Round(y), nivel, No.Texto, Math.Round(Largura), null, No.Cor, No.Nota, No.Link, No.Imagem);
    }

    private sealed record NoAntigo(
        [property: JsonPropertyName("id")] string Id,
        [property: JsonPropertyName("parentId")] string? PaiId,
        [property: JsonPropertyName("order")] double Ordem,
        [property: JsonPropertyName("text")] string Texto,
        [property: JsonPropertyName("side")] int? Lado = null,
        [property: JsonPropertyName("color")] string? Cor = null,
        [property: JsonPropertyName("note")] string? Nota = null,
        [property: JsonPropertyName("link")] string? Link = null,
        [property: JsonPropertyName("image")] ImagemDoMapaMental? Imagem = null);

    private sealed record LigacaoAntiga(
        [property: JsonPropertyName("id")] string Id,
        [property: JsonPropertyName("from")] string De,
        [property: JsonPropertyName("to")] string Para,
        [property: JsonPropertyName("label")] string Rotulo,
        [property: JsonPropertyName("bidirectional")] bool NosDoisSentidos = false);

    private sealed record Guardado(
        [property: JsonPropertyName("nodes")] List<NoAntigo> Nos,
        [property: JsonPropertyName("links")] List<LigacaoAntiga> Ligacoes);
}
