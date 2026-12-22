using System.Text.Json;
using System.Text.Json.Serialization;
using FluentValidation;
using RPGuild.Domain.Campanhas;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Fabula Ultima: um alvo do conflito, cadastrado pelo mestre na bandeja. O ataque pela ficha escolhe o alvo e o servidor
/// compara o Accuracy Check com a Defense dele. Escondida: os jogadores não recebem a Defense nem a Magic Defense, só o
/// "acertou" ou "errou" da rolagem.
/// </summary>
/// <param name="Defesa">Null só na versão de quem não pode ver (alvo escondido, para os jogadores).</param>
/// <param name="DefesaMagica">Opcional (os feitiços, no passo 8).</param>
/// <param name="FichaId">Opcional: a ficha da campanha que o alvo representa (NPC do mestre ou PJ), para os efeitos
/// automáticos chegarem a ela.</param>
public sealed record AlvoDoConflito(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("defense")] int? Defesa,
    [property: JsonPropertyName("magicDefense")] int? DefesaMagica,
    [property: JsonPropertyName("hidden")] bool Escondida,
    [property: JsonPropertyName("characterId")] Guid? FichaId = null);

/// <param name="Id">Null num alvo novo (o servidor cria o id); o id de um alvo que já existe se mantém.</param>
public sealed record AlvoDoConflitoRequest(
    [property: JsonPropertyName("id")] Guid? Id,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("defense")] int Defesa,
    [property: JsonPropertyName("magicDefense")] int? DefesaMagica,
    [property: JsonPropertyName("hidden")] bool Escondida,
    [property: JsonPropertyName("characterId")] Guid? FichaId = null);

/// <summary>
/// A lista inteira de alvos (troca tudo; lista vazia limpa o conflito).
/// </summary>
public sealed record TrocarAlvosDoConflitoRequest([property: JsonPropertyName("targets")] IReadOnlyList<AlvoDoConflitoRequest>? Alvos);

public sealed record AlvosDoConflitoResponse([property: JsonPropertyName("targets")] IReadOnlyList<AlvoDoConflito> Alvos);

public sealed record AlvosDoConflitoEvento(Guid CampaignId, [property: JsonPropertyName("targets")] IReadOnlyList<AlvoDoConflito> Alvos);

public sealed class TrocarAlvosDoConflitoRequestValidator : AbstractValidator<TrocarAlvosDoConflitoRequest>
{
    public TrocarAlvosDoConflitoRequestValidator()
    {
        RuleFor(r => r.Alvos)
            .NotNull().WithMessage("Informe a lista de alvos (targets).")
            .Must(alvos => alvos is null || alvos.Count <= RegrasDosAlvos.Maximo)
            .WithMessage($"O conflito tem no máximo {RegrasDosAlvos.Maximo} alvos.");
        RuleForEach(r => r.Alvos).ChildRules(alvo =>
        {
            alvo.RuleFor(a => a.Nome)
                .Must(nome => !string.IsNullOrWhiteSpace(nome)).WithMessage("Informe o nome do alvo.")
                .Must(nome => nome is null || nome.Trim().Length <= RegrasDosAlvos.NomeTamanhoMaximo)
                .WithMessage($"O nome do alvo pode ter no máximo {RegrasDosAlvos.NomeTamanhoMaximo} caracteres.");
            alvo.RuleFor(a => a.Defesa)
                .InclusiveBetween(0, RegrasDosAlvos.DefesaMaxima)
                .WithMessage($"A Defesa vai de 0 a {RegrasDosAlvos.DefesaMaxima}.");
            alvo.RuleFor(a => a.DefesaMagica)
                .InclusiveBetween(0, RegrasDosAlvos.DefesaMaxima)
                .WithMessage($"A Defesa Mágica vai de 0 a {RegrasDosAlvos.DefesaMaxima}.");
        });
    }
}

/// <summary>
/// Ler, gravar e esconder os alvos do conflito (guardados como JSONB na campanha).
/// </summary>
public static class RegrasDosAlvos
{
    public const int Maximo = 20;
    public const int NomeTamanhoMaximo = 80;
    public const int DefesaMaxima = 99;

    public static IReadOnlyList<AlvoDoConflito> Ler(Campanha campanha)
    {
        try
        {
            return JsonSerializer.Deserialize<List<AlvoDoConflito>>(campanha.AlvosDoConflito, RegrasDeRolagem.Json) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    public static string Gravar(IEnumerable<AlvoDoConflito> alvos) => JsonSerializer.Serialize(alvos, RegrasDeRolagem.Json);

    /// <summary>
    /// <paramref name="completo"/> (o mestre) recebe tudo; os outros não recebem as defesas dos alvos escondidos.
    /// </summary>
    public static IReadOnlyList<AlvoDoConflito> ParaQuemVe(IReadOnlyList<AlvoDoConflito> alvos, bool completo) =>
        completo ? alvos : [.. alvos.Select(a => a.Escondida ? a with { Defesa = null, DefesaMagica = null } : a)];

    public static AlvoDoConflito? Achar(Campanha campanha, Guid id) => Ler(campanha).FirstOrDefault(a => a.Id == id);

    /// <summary>
    /// O número que o ataque precisa alcançar: a Defense, ou a Magic Defense com uma arma Magical (Rare Item, passo 7).
    /// </summary>
    public static int? DefesaContra(AlvoDoConflito alvo, bool magica) => magica ? alvo.DefesaMagica : alvo.Defesa;
}
