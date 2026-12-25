namespace RPGuild.Domain.Homebrew;

/// <summary>
/// Uma criação própria (homebrew) do mestre na campanha de Call of Cthulhu: arma, feitiço, perícia, item ou ocupação.
/// Nasce escondida; liberada, os jogadores põem uma cópia na própria ficha. A cópia é independente: editar ou apagar a
/// criação aqui não mexe nas fichas.
/// </summary>
public sealed class CriacaoDaCampanha
{
    public const int NomeTamanhoMaximo = 60;
    public const int TipoTamanhoMaximo = 20;
    public const int PayloadTamanhoMaximo = 16 * 1024;

    private CriacaoDaCampanha()
    {
    }

    public Guid Id { get; private set; }

    public Guid CampaignId { get; private set; }

    /// <summary>
    /// Um dos <see cref="TiposDeCriacao"/>. Não muda depois de criada.
    /// </summary>
    public string Tipo { get; private set; } = string.Empty;

    public string Nome { get; private set; } = string.Empty;

    /// <summary>
    /// A criação no formato da lista da ficha (JSON), sem id nem nome. A ocupação tem formato próprio, lido pelo front.
    /// </summary>
    public string Payload { get; private set; } = "{}";

    /// <summary>
    /// Os jogadores veem. Falso: só o mestre sabe que existe.
    /// </summary>
    public bool Liberada { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public static CriacaoDaCampanha Criar(Guid campanhaId, string tipo, string nome, string payload, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampaignId = campanhaId,
        Tipo = tipo,
        Nome = nome,
        Payload = payload,
        CreatedAt = agora,
        UpdatedAt = agora,
    };

    public void Editar(string nome, string payload, DateTimeOffset agora)
    {
        Nome = nome;
        Payload = payload;
        UpdatedAt = agora;
    }

    public void Liberar(bool liberada, DateTimeOffset agora)
    {
        Liberada = liberada;
        UpdatedAt = agora;
    }
}

public static class TiposDeCriacao
{
    public const string Arma = "weapon";
    public const string Feitico = "spell";
    public const string Pericia = "skill";
    public const string Item = "item";
    public const string Ocupacao = "occupation";

    public static readonly IReadOnlyList<string> Todos = [Arma, Feitico, Pericia, Item, Ocupacao];
}
