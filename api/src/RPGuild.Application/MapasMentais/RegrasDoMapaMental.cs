using System.Text.RegularExpressions;
using FluentValidation;
using RPGuild.Application.Comum;
using RPGuild.Domain.MapasMentais;

namespace RPGuild.Application.MapasMentais;

public static partial class RegrasDoMapaMental
{
    public const int MaximoNaCampanha = 30;
    public const int MaximoDeNos = 1000;
    public const int MaximoDeLigacoes = 300;
    public const int TextoTamanhoMaximo = 500;

    /// <summary>
    /// Ids criados no front (o do Mind Elixir ou um UUID).
    /// </summary>
    [GeneratedRegex("^[A-Za-z0-9_-]{1,40}$")]
    public static partial Regex Id();

    [GeneratedRegex("^[a-z]{1,20}$")]
    public static partial Regex Cor();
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
        && (n.Id == ConteudoDoMapaMental.RaizId ? n.PaiId is null : IdServe(n.PaiId))
        && double.IsFinite(n.Ordem)
        && !string.IsNullOrWhiteSpace(n.Texto)
        && TextoServe(n.Texto)
        && (n.Lado is null or 0 or 1)
        && (n.Cor is null || RegrasDoMapaMental.Cor().IsMatch(n.Cor));

    private static bool Serve(LigacaoDoMapaMental? l) =>
        l is not null
        && IdServe(l.Id) && IdServe(l.De) && IdServe(l.Para)
        && l.Rotulo is not null && TextoServe(l.Rotulo)
        && PontoServe(l.Curva1) && PontoServe(l.Curva2);

    private static bool IdServe(string? id) => id is not null && RegrasDoMapaMental.Id().IsMatch(id);

    // O jsonb do Postgres não guarda o caractere nulo.
    private static bool TextoServe(string texto) => texto.Length <= RegrasDoMapaMental.TextoTamanhoMaximo && !texto.Contains('\0');

    private static bool PontoServe(PontoDaLigacao? p) => p is null || (double.IsFinite(p.X) && double.IsFinite(p.Y));
}
