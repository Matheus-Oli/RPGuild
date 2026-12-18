namespace RPGuild.Domain.Clocks;

/// <summary>
/// Um Clock (relógio) da campanha de Fabula Ultima (livro básico, p. 52–55): um círculo de 4 a 12 seções, criado e
/// controlado pelo mestre. As seções preenchidas ficam sempre entre 0 e o total. Escondido, só o mestre vê.
/// </summary>
public sealed class ClockDaCampanha
{
    public const int SecoesMinimas = 4;
    public const int SecoesMaximas = 12;

    private ClockDaCampanha()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    public string Nome { get; private set; } = string.Empty;

    /// <summary>
    /// "progress" ou "threat" (Progresso ou Ameaça). Só sugere a conta da ajuda de avanço: o mestre troca na hora.
    /// </summary>
    public string Tipo { get; private set; } = string.Empty;

    public int Secoes { get; private set; }

    public int Preenchidas { get; private set; }

    public bool VisivelParaJogadores { get; private set; }

    /// <summary>
    /// A posição na lista (0 = primeiro).
    /// </summary>
    public int Ordem { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public bool Completo => Preenchidas >= Secoes;

    public static ClockDaCampanha Criar(
        Guid campanhaId, string nome, string tipo, int secoes, bool visivel, int ordem, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        Nome = nome,
        Tipo = tipo,
        Secoes = secoes,
        Preenchidas = 0,
        VisivelParaJogadores = visivel,
        Ordem = ordem,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    /// <summary>
    /// Troca nome, tipo, seções e visibilidade. Com menos seções, as preenchidas param no novo total.
    /// </summary>
    public void Editar(string nome, string tipo, int secoes, bool visivel, DateTimeOffset agora)
    {
        Nome = nome;
        Tipo = tipo;
        Secoes = secoes;
        Preenchidas = Math.Min(Preenchidas, secoes);
        VisivelParaJogadores = visivel;
        UpdatedAt = agora;
    }

    /// <summary>
    /// Preenche (delta positivo) ou apaga (negativo) seções, parando em 0 e no total.
    /// </summary>
    public void Avancar(int delta, DateTimeOffset agora)
    {
        Preenchidas = Math.Clamp(Preenchidas + delta, 0, Secoes);
        UpdatedAt = agora;
    }

    public void MudarOrdem(int ordem, DateTimeOffset agora)
    {
        if (Ordem == ordem)
        {
            return;
        }

        Ordem = ordem;
        UpdatedAt = agora;
    }
}
