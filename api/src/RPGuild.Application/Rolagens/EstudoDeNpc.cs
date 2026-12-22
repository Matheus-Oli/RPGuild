using System.Text.Json;
using System.Text.Json.Nodes;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// Fabula Ultima, passo 18: estudar a ficha de um NPC (livro básico, p. 319). O jogador faz um Check aberto de
/// (INS + INS) — chave <c>study</c> — e o resultado libera faixas da ficha: 7+ patente, espécie, PV e PM máximos; 10+
/// também Traços, Atributos, Defense, Magic Defense e Afinidades; 13+ também os ataques básicos e feitiços. O jogador não
/// lê a ficha do NPC (é do mestre): quem monta o que ele vê é o servidor, com as contas do front (<c>npc/modelo.ts</c>):
/// mudou uma, mude a outra.
/// </summary>
public static class EstudoDeNpc
{
    public const string Chave = "study";

    private static readonly string[] Atributos = ["dex", "ins", "mig", "wlp"];
    private static readonly string[] Tipos = ["physical", "air", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];

    /// <summary>
    /// A faixa do resultado (0 a 3). Fumble não revela nada.
    /// </summary>
    public static int Faixa(int total, bool fumble, bool omnidex = false) =>
        fumble ? 0 : omnidex ? 3 : total >= 13 ? 3 : total >= 10 ? 2 : total >= 7 ? 1 : 0;

    /// <summary>
    /// O Omnidex (acessório raro do Atlas Techno Fantasy, p. 85) equipado na ficha de quem estuda: qualquer resultado 12
    /// ou menor vale 13, menos o Fumble. Lê <c>equipment.accessory</c> e o item com <c>rare.example</c> "omnidex".
    /// </summary>
    public static bool TemOmnidex(string dadosDaFicha)
    {
        try
        {
            using var doc = JsonDocument.Parse(dadosDaFicha);
            var raiz = doc.RootElement;
            if (!raiz.TryGetProperty("equipment", out var equip) || !equip.TryGetProperty("accessory", out var acessorio)
                || acessorio.ValueKind != JsonValueKind.String
                || !raiz.TryGetProperty("inventory", out var inv) || !inv.TryGetProperty("items", out var itens)
                || itens.ValueKind != JsonValueKind.Array)
            {
                return false;
            }

            var id = acessorio.GetString();
            return itens.EnumerateArray().Any(i =>
                i.ValueKind == JsonValueKind.Object
                && i.TryGetProperty("id", out var iid) && iid.ValueKind == JsonValueKind.String && iid.GetString() == id
                && i.TryGetProperty("rare", out var raro) && raro.ValueKind == JsonValueKind.Object
                && raro.TryGetProperty("example", out var ex) && ex.ValueKind == JsonValueKind.String && ex.GetString() == "omnidex");
        }
        catch (JsonException)
        {
            return false;
        }
    }

    private static JsonObject? Ler(string dados)
    {
        try
        {
            return JsonNode.Parse(dados) as JsonObject;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    /// <summary>
    /// A ficha é de um NPC simplificado que o mestre deixou "em cena" (pode ser estudado).
    /// </summary>
    public static bool PodeEstudar(string dados) =>
        Ler(dados) is { } d && d["kind"]?.GetValue<string>() == "npc" && (d["npc"] as JsonObject)?["inScene"]?.GetValue<bool>() == true;

    /// <summary>
    /// A época do estudo: sobe quando o NPC escalona ou muda de ficha (Estudar vale de novo, p. 319).
    /// </summary>
    public static int Epoca(string dados) =>
        Ler(dados) is { } d && (d["npc"] as JsonObject)?["studyEpoch"] is { } e && e.GetValueKind() == JsonValueKind.Number ? e.GetValue<int>() : 0;

    private static int Inteiro(JsonNode? no, int padrao) =>
        no is not null && no.GetValueKind() == JsonValueKind.Number ? (int)Math.Round(no.GetValue<double>()) : padrao;

    private static string Texto(JsonNode? no) => no is not null && no.GetValueKind() == JsonValueKind.String ? no.GetValue<string>() : string.Empty;

    private static int Passos(int baseDoDado, int quantos) => Math.Min(12, baseDoDado + 2 * quantos);

    /// <summary>
    /// O que o resultado libera, em JSON (as chaves de cima da faixa que o resultado não alcança ficam de fora).
    /// </summary>
    public static JsonObject Revelar(Guid npcId, string nome, string dados, int faixa)
    {
        var resposta = new JsonObject { ["npcId"] = npcId.ToString(), ["name"] = nome, ["tier"] = faixa };
        if (faixa <= 0 || Ler(dados) is not { } d)
        {
            return resposta;
        }

        var npc = d["npc"] as JsonObject ?? [];
        var nivel = Math.Clamp(Inteiro(d["level"], 5), 5, 60);
        var faixasDeNivel = nivel >= 60 ? 3 : nivel >= 40 ? 2 : nivel >= 20 ? 1 : 0;
        var baseDosAtributos = d["attributes"] as JsonObject ?? [];
        var aumentos = (npc["raises"] as JsonArray ?? []).Select(Texto).Where(Atributos.Contains).Take(faixasDeNivel).ToList();
        var dado = Atributos.ToDictionary(
            a => a,
            a => Passos(Inteiro(baseDosAtributos[a], 8), aumentos.Count(x => x == a)));
        var posto = Texto(npc["rank"]) is "elite" or "champion" ? Texto(npc["rank"]) : "soldier";
        var substituidos = Math.Clamp(Inteiro(npc["replaces"], 1), 1, 10);
        var especie = Texto(npc["species"]);

        var ajuste = npc["adjust"] as JsonObject ?? [];
        // PV e PM de poderes entram antes de a patente multiplicar (p. 295).
        var hpBase = 2 * nivel + 5 * dado["mig"] + Inteiro(ajuste["powerHp"], 0);
        var hp = (posto == "elite" ? hpBase * 2 : posto == "champion" ? hpBase * substituidos : hpBase) + Inteiro(ajuste["hp"], 0);
        var mpBase = nivel + 5 * dado["wlp"] + Inteiro(ajuste["powerMp"], 0);
        var mp = (posto == "champion" ? mpBase * 2 : mpBase) + Inteiro(ajuste["mp"], 0);

        resposta["rank"] = posto;
        resposta["species"] = especie;
        resposta["hpMax"] = hp;
        resposta["mpMax"] = mp;
        if (faixa < 2)
        {
            return resposta;
        }

        resposta["traits"] = new JsonArray([.. (npc["traits"] as JsonArray ?? []).Select(Texto).Where(t => t.Length > 0).Select(t => (JsonNode)t)]);
        resposta["attributes"] = new JsonObject { ["dex"] = dado["dex"], ["ins"] = dado["ins"], ["mig"] = dado["mig"], ["wlp"] = dado["wlp"] };
        resposta["defense"] = dado["dex"] + Inteiro(ajuste["defense"], 0);
        resposta["magicDefense"] = dado["ins"] + Inteiro(ajuste["magicDefense"], 0);
        resposta["affinities"] = Afinidades(d, npc, especie);
        if (faixa < 3)
        {
            return resposta;
        }

        var bonusDePrecisao = nivel / 10;
        var bonusDeDano = faixasDeNivel * 5;
        var ataques = new JsonArray();
        foreach (var a in (npc["attacks"] as JsonArray ?? []).OfType<JsonObject>())
        {
            var par = (a["attributes"] as JsonArray ?? []).Select(Texto).Where(Atributos.Contains).Take(2).ToList();
            while (par.Count < 2)
            {
                par.Add(par.Count == 0 ? "dex" : "mig");
            }

            ataques.Add(new JsonObject
            {
                ["name"] = Texto(a["name"]),
                ["attributes"] = new JsonArray(par.Select(x => (JsonNode)x).ToArray()),
                ["accuracy"] = bonusDePrecisao + Inteiro(a["accuracy"], 0),
                ["damage"] = Inteiro(a["damage"], 5) + bonusDeDano,
                ["damageType"] = Texto(a["type"]) is { Length: > 0 } t ? t : "physical",
                ["ranged"] = a["ranged"]?.GetValueKind() == JsonValueKind.True,
                ["notes"] = Texto(a["notes"]),
            });
        }

        var feiticos = new JsonArray();
        foreach (var s in (npc["spells"] as JsonArray ?? []).OfType<JsonObject>())
        {
            feiticos.Add(new JsonObject
            {
                ["name"] = Texto(s["name"]),
                ["cost"] = Inteiro(s["cost"], 10),
                ["target"] = Texto(s["target"]),
                ["damage"] = s["damage"] is { } n && n.GetValueKind() == JsonValueKind.Number ? Inteiro(n, 0) + bonusDeDano : null,
                ["damageType"] = Texto(s["type"]) is { Length: > 0 } t ? t : "physical",
                ["effect"] = Texto(s["effect"]),
            });
        }

        resposta["attacks"] = ataques;
        resposta["spells"] = feiticos;
        return resposta;
    }

    /// <summary>
    /// As afinidades que valem (Absorb vence tudo; Immune vence Resistant e Vulnerable; Vulnerable e Resistant juntos se
    /// anulam), com as da espécie (p. 304–305) e as escritas na ficha.
    /// </summary>
    private static JsonObject Afinidades(JsonObject d, JsonObject npc, string especie)
    {
        var fontes = Tipos.ToDictionary(t => t, _ => new List<string>());
        void Por(string tipo, string afinidade)
        {
            if (fontes.TryGetValue(tipo, out var lista))
            {
                lista.Add(afinidade);
            }
        }

        var escolhas = (npc["choices"] as JsonArray ?? []).Select(Texto).ToList();
        switch (especie)
        {
            case "construct":
                Por("poison", "immune");
                Por("earth", "resistant");
                break;
            case "demon":
                foreach (var t in escolhas.Take(2))
                {
                    Por(t, "resistant");
                }

                break;
            case "elemental":
                Por("poison", "immune");
                foreach (var t in escolhas.Take(1))
                {
                    Por(t, "immune");
                }

                break;
            case "undead":
                Por("dark", "immune");
                Por("poison", "immune");
                Por("light", "vulnerable");
                break;
            case "plant":
                foreach (var t in escolhas.Take(1).Where(t => t is "air" or "fire" or "ice" or "bolt"))
                {
                    Por(t, "vulnerable");
                }

                break;
        }

        var escritas = d["affinities"] as JsonObject ?? [];
        foreach (var t in Tipos)
        {
            if (Texto(escritas[t]) is { Length: > 0 } a)
            {
                Por(t, a);
            }
        }

        var r = new JsonObject();
        foreach (var t in Tipos)
        {
            var f = fontes[t];
            var final = f.Contains("absorb") ? "absorb"
                : f.Contains("immune") ? "immune"
                : f.Contains("vulnerable") && f.Contains("resistant") ? null
                : f.Contains("vulnerable") ? "vulnerable"
                : f.Contains("resistant") ? "resistant"
                : null;
            if (final is not null)
            {
                r[t] = final;
            }
        }

        return r;
    }
}
