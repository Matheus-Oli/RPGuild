namespace RPGuild.Domain.Homebrew;

/// <summary>
/// Uma criação própria (homebrew) do mestre na campanha : armas, magias, itens, talentos, espécies, classes…
/// Nasce escondida; liberada, os jogadores põem uma cópia na própria ficha. A cópia é independente: editar ou apagar a
/// criação aqui não mexe nas fichas.
/// </summary>
public sealed class CriacaoDaCampanha
{
    public const int NomeTamanhoMaximo = 80;
    public const int TipoTamanhoMaximo = 20;
    public const int PayloadTamanhoMaximo = 48 * 1024;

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
    /// A criação (JSON), sem id nem nome. No Call of Cthulhu é o formato da lista da ficha; nos outros sistemas o formato
    /// é do front.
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

    public const string Talento = "feat";
    public const string Especie = "species";
    public const string Antecedente = "background";
    public const string Armadura = "armor";
    public const string Escudo = "shield";
    public const string Acessorio = "accessory";
    public const string PoderHeroico = "heroic";
    public const string Classe = "class";
    public const string Subclasse = "subclass";

    public static readonly IReadOnlyList<string> Todos =
    [
        Arma, Feitico, Pericia, Item, Ocupacao, Talento, Especie, Antecedente, Armadura, Escudo, Acessorio, PoderHeroico, Classe, Subclasse,
    ];
}
