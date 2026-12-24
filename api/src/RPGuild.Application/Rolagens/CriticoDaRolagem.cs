using System.Text.Json;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

public enum Critico
{
    Nenhum,
    Sucesso,
    Falha,
}

/// <summary>
/// O que conta como crítico em cada sistema, igual ao que a bandeja destaca. Call of Cthulhu: o nível do teste ("critical"
/// ou "fumble"). Fabula Ultima: o Critical e o Fumble do Check. Nos outros (D&amp;D): 20 ou 1 natural num d20 que valeu,
/// e o 20 ganha do 1 (<c>naturalDaRolagem</c>, em <c>web/src/features/rolagens/regras.ts</c>).
/// </summary>
public static class CriticoDaRolagem
{
    // Os ids semeados em CampanhaConfiguration.
    public const int CallOfCthulhu = 4;
    public const int FabulaUltima = 6;

    public static Critico Ler(int sistemaId, Rolagem rolagem)
    {
        if (sistemaId is not (CallOfCthulhu or FabulaUltima))
        {
            return Natural(rolagem.Resultados);
        }

        var teste = rolagem.Teste is null
            ? null
            : JsonSerializer.Deserialize<TesteDaRolagemResponse>(rolagem.Teste, RegrasDeRolagem.Json);
        var (sucesso, falha) = sistemaId == CallOfCthulhu
            ? (teste?.Nivel == NivelDeSucesso.Critico, teste?.Nivel == NivelDeSucesso.Desastre)
            : (teste?.Critical == true, teste?.Fumble == true);
        return sucesso ? Critico.Sucesso : falha ? Critico.Falha : Critico.Nenhum;
    }

    private static Critico Natural(string resultados)
    {
        using var json = JsonDocument.Parse(resultados);
        var valores = json.RootElement.EnumerateArray()
            .Where(termo => termo.TryGetProperty("sides", out var lados) && lados.GetInt32() == 20)
            .SelectMany(termo => termo.GetProperty("dice").EnumerateArray())
            .Where(dado => !dado.GetProperty("dropped").GetBoolean())
            .Select(dado => dado.GetProperty("value").GetInt32())
            .ToList();
        return valores.Contains(20) ? Critico.Sucesso : valores.Contains(1) ? Critico.Falha : Critico.Nenhum;
    }
}
