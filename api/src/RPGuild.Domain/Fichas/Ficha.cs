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

    /// <summary>
    /// "Personagem pronto": ficha que o mestre criou para um jogador usar. Com o mestre, espera ser escolhida; com um
    /// jogador, ele joga com ela, mas não muda o que veio pronto. Continua marcada nas duas mãos.
    /// </summary>
    public bool Pronta { get; private set; }

    /// <summary>
    /// Só nas prontas: os jogadores veem e podem escolher. Continua ligado enquanto ela está com um jogador, para os
    /// outros verem quem escolheu; ao voltar para o mestre, desliga.
    /// </summary>
    public bool Disponivel { get; private set; }

    /// <summary>
    /// Só nas prontas: os jogadores que a veem quando está disponível. Null é a mesa toda.
    /// </summary>
    public List<Guid>? VisivelPara { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static Ficha Criar(
        Guid campanhaId, Guid donoId, string nome, string? retratoPath, string dados, string anotacoes, DateTimeOffset agora, bool pronta = false) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        OwnerId = donoId,
        Nome = nome,
        RetratoPath = retratoPath,
        Dados = dados,
        Anotacoes = anotacoes,
        Pronta = pronta,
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
    /// A ficha vai para o mestre (saída do jogador, ou personagem pronto devolvido), com o mesmo nome, retrato e dados.
    /// O personagem pronto volta indisponível, até o mestre ligar de novo. O updated_at anda.
    /// </summary>
    public void PassarParaOMestre(Guid mestreId, DateTimeOffset agora)
    {
        OwnerId = mestreId;
        Disponivel = false;
        UpdatedAt = agora;
    }

    /// <summary>
    /// O mestre marca a ficha dele como personagem pronto (ou de volta a NPC), liga ou desliga e escolhe quem vê. O
    /// updated_at não anda: o conteúdo é o mesmo.
    /// </summary>
    public void Disponibilizar(bool pronta, bool disponivel, IEnumerable<Guid>? visivelPara)
    {
        Pronta = pronta;
        Disponivel = pronta && disponivel;
        VisivelPara = pronta && visivelPara is not null ? [.. visivelPara.Distinct()] : null;
    }

    /// <summary>
    /// Disponível para este jogador (sem olhar se já foi escolhida).
    /// </summary>
    public bool DisponivelPara(Guid jogadorId) => Pronta && Disponivel && (VisivelPara is null || VisivelPara.Contains(jogadorId));

    /// <summary>
    /// O jogador escolheu o personagem pronto: a própria ficha troca de dono, sem cópia.
    /// </summary>
    public void Escolher(Guid jogadorId, DateTimeOffset agora)
    {
        OwnerId = jogadorId;
        UpdatedAt = agora;
    }
}
