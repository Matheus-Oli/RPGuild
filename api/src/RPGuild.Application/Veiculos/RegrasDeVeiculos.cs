using System.Text.Json;
using System.Text.Json.Nodes;
using FluentValidation;
using RPGuild.Domain.Veiculos;

namespace RPGuild.Application.Veiculos;

/// <summary>
/// O Veículo de Grupo do Atlas Techno Fantasy (Fabula Ultima, passo 17).
/// </summary>
public static class RegrasDeVeiculos
{
    /// <summary>
    /// O id do sistema "fu" (semeado em CampanhaConfiguration).
    /// </summary>
    public const int SistemaFabulaUltima = 6;

    public const int MaximoPorCampanha = 5;
    public const int NivelMinimo = 5;
    public const int NivelMaximo = 60;

    public const string Tripulante = "crew";
    public const string Individual = "solo";

    public static readonly IReadOnlySet<string> Papeis = new HashSet<string> { Tripulante, Individual };

    public static readonly IReadOnlyList<string> Condicoes = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];

    /// <summary>
    /// O que há de errado na ficha do veículo (null = serve).
    /// </summary>
    public static string? ProblemaNosDados(JsonElement dados)
    {
        if (dados.ValueKind != JsonValueKind.Object)
        {
            return "A ficha do veículo precisa ser um objeto.";
        }

        return dados.GetRawText().Length > VeiculoDoGrupo.DadosTamanhoMaximo ? "A ficha do veículo passa de 32 KB." : null;
    }

    /// <summary>
    /// O nível da ficha do veículo (<c>level</c>), no mínimo 5.
    /// </summary>
    public static int NivelDosDados(JsonObject dados)
    {
        try
        {
            return dados["level"] is JsonValue v && v.TryGetValue<double>(out var n)
                ? Math.Clamp((int)Math.Round(n), NivelMinimo, NivelMaximo)
                : NivelMinimo;
        }
        catch (Exception ex) when (ex is FormatException or InvalidOperationException)
        {
            return NivelMinimo;
        }
    }

    /// <summary>
    /// O maior nível entre os personagens de jogador do grupo (a regra do livro: o veículo nasce e é atualizado com ele).
    /// </summary>
    public static int NivelDoGrupo(IEnumerable<string> dadosDasFichas)
    {
        var maior = NivelMinimo;
        foreach (var texto in dadosDasFichas)
        {
            try
            {
                if (JsonNode.Parse(texto) is JsonObject o && o["system"]?.GetValue<string>() == "fu")
                {
                    maior = Math.Max(maior, NivelDosDados(o));
                }
            }
            catch (Exception ex) when (ex is JsonException or FormatException or InvalidOperationException)
            {
                // Ficha ilegível: fica de fora da conta.
            }
        }

        return maior;
    }

    /// <summary>
    /// Mescla as chaves permitidas do estado na batalha (hp, mp, statuses, surrendered). Devolve o problema, se houver.
    /// </summary>
    public static string? MesclarEstado(JsonObject batalha, JsonElement estado)
    {
        if (estado.ValueKind != JsonValueKind.Object)
        {
            return "O estado precisa ser um objeto.";
        }

        foreach (var chave in new[] { "hp", "mp" })
        {
            if (!estado.TryGetProperty(chave, out var valor))
            {
                continue;
            }

            if (valor.ValueKind == JsonValueKind.Null)
            {
                batalha[chave] = null;
            }
            else if (valor.ValueKind == JsonValueKind.Number && valor.TryGetInt32(out var n) && n is >= 0 and <= 999999)
            {
                batalha[chave] = n;
            }
            else
            {
                return $"O valor de {chave} vai de 0 a 999.999 (ou nulo, para cheio).";
            }
        }

        if (estado.TryGetProperty("surrendered", out var rendeu))
        {
            if (rendeu.ValueKind is not (JsonValueKind.True or JsonValueKind.False))
            {
                return "surrendered precisa ser verdadeiro ou falso.";
            }

            batalha["surrendered"] = rendeu.GetBoolean();
        }

        if (estado.TryGetProperty("statuses", out var condicoes))
        {
            if (condicoes.ValueKind != JsonValueKind.Object)
            {
                return "statuses precisa ser um objeto.";
            }

            var atuais = batalha["statuses"] as JsonObject ?? new JsonObject();
            foreach (var c in condicoes.EnumerateObject())
            {
                if (!Condicoes.Contains(c.Name) || c.Value.ValueKind is not (JsonValueKind.True or JsonValueKind.False))
                {
                    return "As condições são slow, dazed, weak, shaken, enraged e poisoned, cada uma verdadeira ou falsa.";
                }

                atuais[c.Name] = c.Value.GetBoolean();
            }

            batalha["statuses"] = atuais;
        }

        return null;
    }
}

public sealed class SalvarVeiculoRequestValidator : AbstractValidator<SalvarVeiculoRequest>
{
    public SalvarVeiculoRequestValidator()
    {
        RuleFor(r => r.Nome)
            .Cascade(CascadeMode.Stop)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("Dê um nome ao veículo.")
            .MaximumLength(VeiculoDoGrupo.NomeTamanhoMaximo)
            .WithMessage($"O nome pode ter no máximo {VeiculoDoGrupo.NomeTamanhoMaximo} caracteres.");
        RuleFor(r => r.Dados).NotNull().WithMessage("Informe a ficha do veículo.");
    }
}

public sealed class ModoDoVeiculoRequestValidator : AbstractValidator<ModoDoVeiculoRequest>
{
    public ModoDoVeiculoRequestValidator() =>
        RuleFor(r => r.Ativo).NotNull().WithMessage("Informe se o modo veículo fica ligado.");
}

public sealed class TripulacaoRequestValidator : AbstractValidator<TripulacaoRequest>
{
    public TripulacaoRequestValidator()
    {
        RuleFor(r => r.FichaId).NotNull().WithMessage("Informe a ficha.");
        RuleFor(r => r.Papel)
            .Must(p => string.IsNullOrEmpty(p) || RegrasDeVeiculos.Papeis.Contains(p))
            .WithMessage("O papel é crew (tripulante), solo (individual) ou nulo (sai da cena).");
    }
}

public sealed class EstadoDoVeiculoRequestValidator : AbstractValidator<EstadoDoVeiculoRequest>
{
    public EstadoDoVeiculoRequestValidator() =>
        RuleFor(r => r.Estado).NotNull().WithMessage("Informe o estado do veículo.");
}
