namespace RPGuild.Domain.Fichas;

/// <summary>
/// Ficha de personagem numa campanha. Quando o dono é o mestre da campanha, é uma ficha de NPC (não há coluna para isso).
/// <see cref="Dados"/> e <see cref="Anotacoes"/> são objetos JSON livres, guardados como texto do JSONB; a estrutura
/// vem com o módulo Conteúdo D&amp;D.
/// </summary>
public sealed class Ficha
{
    private Ficha()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    // A FK para users é Restrict: a ficha só troca de dono ou some pela decisão do mestre na saída do jogador
    // (PassarParaOMestre ou exclusão), nunca como efeito colateral.
    public Guid OwnerId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    public string? RetratoPath { get; private set; }

    public string Dados { get; private set; } = "{}";

    public string Anotacoes { get; private set; } = "{}";

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static Ficha Criar(
        Guid campanhaId, Guid donoId, string nome, string? retratoPath, string dados, string anotacoes, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        OwnerId = donoId,
        Nome = nome,
        RetratoPath = retratoPath,
        Dados = dados,
        Anotacoes = anotacoes,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    /// <summary>
    /// Grava o resultado de um PATCH (os campos já com o merge aplicado). O updated_at sempre anda.
    /// </summary>
    public void Atualizar(string nome, string? retratoPath, string dados, string anotacoes, DateTimeOffset agora)
    {
        Nome = nome;
        RetratoPath = retratoPath;
        Dados = dados;
        Anotacoes = anotacoes;
        UpdatedAt = agora;
    }

    /// <summary>
    /// Na saída do jogador: a ficha vira NPC do mestre, com o mesmo nome, retrato e dados. O updated_at anda.
    /// </summary>
    public void PassarParaOMestre(Guid mestreId, DateTimeOffset agora)
    {
        OwnerId = mestreId;
        UpdatedAt = agora;
    }
}
