using System.Text.RegularExpressions;
using FluentValidation;
using RPGuild.Application.Comum;
using RPGuild.Domain.MapasMentais;

namespace RPGuild.Application.MapasMentais;

public static partial class RegrasDoMapaMental
{
    public const int MaximoNaCampanha = 30;
    public const int MaximoDeNos = 1000;
    public const int MaximoDeLigacoes = 2000;
    public const int TextoTamanhoMaximo = 500;
    public const int NotaTamanhoMaximo = 4000;
    public const int LinkTamanhoMaximo = 2000;
    public const int MaximoDeComentarios = 500;
    public const int MaximoDeVersoes = 40;
    public const int PontosTamanhoMaximo = 12_000;
    public const double LugarMaisLonge = 1_000_000;
    public const double LadoMaximo = 20_000;

    /// <summary>
    /// Do conteúdo guardado, em caracteres: as notas de 1000 itens passariam de 4 MB.
    /// </summary>
    public const int ConteudoTamanhoMaximo = 1_200_000;

    /// <summary>
    /// Uma versão a cada tanto tempo de edição, ou antes de apagar muita coisa de uma vez.
    /// </summary>
    public static readonly TimeSpan IntervaloEntreVersoes = TimeSpan.FromMinutes(5);
    public const int MuitosApagados = 5;

    /// <summary>
    /// Ids criados no front (um UUID; os antigos, do Mind Elixir).
    /// </summary>
    [GeneratedRegex("^[A-Za-z0-9_-]{1,42}$")]
    public static partial Regex Id();

    [GeneratedRegex("^/campanhas/[0-9a-f-]{36}/(fichas|documentos)/[0-9a-f-]{36}$")]
    private static partial Regex LinkDoSite();

    /// <summary>
    /// Só http, https ou uma ficha ou documento do site: nada de "javascript:".
    /// </summary>
    public static bool LinkServe(string link) =>
        link.Length <= LinkTamanhoMaximo
        && (LinkDoSite().IsMatch(link)
            || (Uri.TryCreate(link, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
                && link.StartsWith("http", StringComparison.OrdinalIgnoreCase)));

    /// <summary>
    /// A chave de uma cor ou de uma forma.
    /// </summary>
    [GeneratedRegex("^[a-z]{1,20}$")]
    public static partial Regex Chave();

    /// <summary>
    /// "x y x y ...", com no máximo uma casa decimal.
    /// </summary>
    [GeneratedRegex(@"^\d{1,5}(\.\d)? \d{1,5}(\.\d)?( \d{1,5}(\.\d)? \d{1,5}(\.\d)?)*$")]
    public static partial Regex Pontos();
}

public static class ErrosDoMapaMental
{
    public static readonly Erro NaoEncontrado = new(
        TipoErro.NaoEncontrado, "Mapa mental não encontrado", "O mapa mental não existe ou não é desta campanha.");

    public static readonly Erro Travado = new(
        TipoErro.Proibido,
        "Mapa mental travado",
        "O mestre travou este mapa mental: por enquanto, só dá para ler.",
        new Dictionary<string, object> { ["code"] = "mind_map_locked" });

    public static readonly Erro SoOMestreTrava = new(
        TipoErro.Proibido, "Só o mestre", "Só o mestre trava ou destrava o mapa mental.");

    public static readonly Erro MapasDemais = new(
        TipoErro.Conflito, "Mapas demais", $"A campanha já tem {RegrasDoMapaMental.MaximoNaCampanha} mapas mentais, o máximo.");

    public static readonly Erro GrandeDemais = new(
        TipoErro.Conflito,
        "Mapa grande demais",
        $"O mapa mental pode ter até {RegrasDoMapaMental.MaximoDeNos} itens e {RegrasDoMapaMental.MaximoDeLigacoes} ligações.");

    public static readonly Erro PesadoDemais = new(
        TipoErro.Conflito, "Mapa grande demais", "O mapa mental tem texto ou desenho demais. Apague alguns desenhos ou encurte as notas.");

    public static readonly Erro ImagemDeFora = new(
        TipoErro.Validacao, "Imagem inválida", "Envie a imagem pelo site.");

    public static readonly Erro ItemNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Item não encontrado", "Alguém apagou este item do mapa.");

    public static readonly Erro ComentarioNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Comentário não encontrado", "O comentário não existe mais.");

    public static readonly Erro ComentarioDeOutro = new(
        TipoErro.Proibido, "Comentário de outra pessoa", "Só o autor ou o mestre apaga o comentário.");

    public static readonly Erro ComentariosDemais = new(
        TipoErro.Conflito, "Comentários demais", $"O mapa mental já tem {RegrasDoMapaMental.MaximoDeComentarios} comentários, o máximo.");

    public static readonly Erro VersaoNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Versão não encontrada", "Esta versão do mapa mental não existe mais.");
}

public sealed class CriarMapaMentalRequestValidator : AbstractValidator<CriarMapaMentalRequest>
{
    public CriarMapaMentalRequestValidator()
    {
        RuleFor(r => r.Nome)
            .Cascade(CascadeMode.Stop)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome ao mapa mental.")
            .MaximumLength(MapaMental.NomeTamanhoMaximo)
            .WithMessage($"O nome pode ter no máximo {MapaMental.NomeTamanhoMaximo} caracteres.");
    }
}

public sealed class EditarMapaMentalRequestValidator : AbstractValidator<EditarMapaMentalRequest>
{
    public EditarMapaMentalRequestValidator()
    {
        RuleFor(r => r.Nome)
            .Cascade(CascadeMode.Stop)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome ao mapa mental.")
            .MaximumLength(MapaMental.NomeTamanhoMaximo)
            .WithMessage($"O nome pode ter no máximo {MapaMental.NomeTamanhoMaximo} caracteres.")
            .When(r => r.Nome is not null);
    }
}

public sealed class ComentarRequestValidator : AbstractValidator<ComentarRequest>
{
    public ComentarRequestValidator()
    {
        RuleFor(r => r.NoId).NotEmpty().WithMessage("Informe o item.");
        RuleFor(r => r.Texto)
            .Cascade(CascadeMode.Stop)
            .Must(t => !string.IsNullOrWhiteSpace(t) && !t.Contains('\0')).WithMessage("Escreva o comentário.")
            .MaximumLength(ComentarioDoMapaMental.TextoTamanhoMaximo)
            .WithMessage($"O comentário pode ter no máximo {ComentarioDoMapaMental.TextoTamanhoMaximo} caracteres.");
    }
}

public sealed class MudarMapaMentalRequestValidator : AbstractValidator<MudarMapaMentalRequest>
{
    public MudarMapaMentalRequestValidator()
    {
        RuleFor(r => r.Nos)
            .Must(nos => nos is null || (nos.Count <= RegrasDoMapaMental.MaximoDeNos && nos.All(Serve)))
            .WithMessage("Há um item inválido na mudança.");
        RuleFor(r => r.Ligacoes)
            .Must(ligacoes => ligacoes is null || (ligacoes.Count <= RegrasDoMapaMental.MaximoDeLigacoes && ligacoes.All(Serve)))
            .WithMessage("Há uma ligação inválida na mudança.");
        RuleFor(r => r.Apagados)
            .Must(ids => ids is null
                || (ids.Count <= RegrasDoMapaMental.MaximoDeNos + RegrasDoMapaMental.MaximoDeLigacoes && ids.All(IdServe)))
            .WithMessage("Há um id inválido na mudança.");
    }

    private static bool Serve(NoDoMapaMental? n) =>
        n is not null
        && IdServe(n.Id)
        && n.Tipo is not null && TiposDeNo.Todos.Contains(n.Tipo)
        && LugarServe(n.X) && LugarServe(n.Y)
        && double.IsFinite(n.Ordem)
        && n.Texto is not null && TextoServe(n.Texto)
        && LadoServe(n.Largura) && LadoServe(n.Altura)
        && ChaveServe(n.Cor)
        && (n.Nota is null || (n.Nota.Length <= RegrasDoMapaMental.NotaTamanhoMaximo && !n.Nota.Contains('\0')))
        && (n.Link is null || RegrasDoMapaMental.LinkServe(n.Link))
        && (n.Imagem is null || (n.Imagem.Url is not null && n.Imagem.Largura is > 0 and <= 20_000 && n.Imagem.Altura is > 0 and <= 20_000))
        && (n.Tipo == TiposDeNo.Forma ? n.Forma is not null && ChaveServe(n.Forma) : n.Forma is null)
        && (n.Tamanho is null or (>= 0 and <= 3))
        && (n.Tipo == TiposDeNo.Desenho
            ? n is { Largura: not null, Altura: not null, Pontos.Length: <= RegrasDoMapaMental.PontosTamanhoMaximo } && RegrasDoMapaMental.Pontos().IsMatch(n.Pontos)
            : n.Pontos is null);

    private static bool Serve(LigacaoDoMapaMental? l) =>
        l is not null
        && IdServe(l.Id) && IdServe(l.De) && IdServe(l.Para)
        && l.Rotulo is not null && TextoServe(l.Rotulo)
        && ChaveServe(l.Cor);

    private static bool LugarServe(double v) => double.IsFinite(v) && Math.Abs(v) <= RegrasDoMapaMental.LugarMaisLonge;

    private static bool LadoServe(double? v) => v is null or (> 0 and <= RegrasDoMapaMental.LadoMaximo);

    private static bool ChaveServe(string? chave) => chave is null || RegrasDoMapaMental.Chave().IsMatch(chave);

    private static bool IdServe(string? id) => id is not null && RegrasDoMapaMental.Id().IsMatch(id);

    // O jsonb do Postgres não guarda o caractere nulo.
    private static bool TextoServe(string texto) => texto.Length <= RegrasDoMapaMental.TextoTamanhoMaximo && !texto.Contains('\0');
}
