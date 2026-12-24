namespace RPGuild.Domain.Conversas;

/// <summary>
/// Conversa: entre dois amigos (com <see cref="ChaveDoPar"/>), num grupo de amigos (com nome e dono) ou a da mesa de uma
/// campanha (com <see cref="CampanhaId"/>), em que participam o mestre e os jogadores.
/// </summary>
public sealed class Conversa
{
    public const int NomeTamanhoMaximo = 60;

    /// <summary>Contando o dono.</summary>
    public const int MaximoDeMembros = 20;

    private Conversa()
    {
    }

    public Guid Id { get; private set; }

    /// <summary>Null na conversa de dois.</summary>
    public string? Nome { get; private set; }

    /// <summary>Quem administra o grupo. Null na conversa de dois.</summary>
    public Guid? OwnerId { get; private set; }

    /// <summary>
    /// Os dois ids em ordem fixa: única no banco, então cada par tem uma conversa só. Null nas outras.
    /// </summary>
    public string? ChaveDoPar { get; private set; }

    /// <summary>A campanha de que este é o chat (uma conversa por campanha). Null nas outras.</summary>
    public Guid? CampanhaId { get; private set; }

    /// <summary>A foto do grupo, no storage. Null nas outras e no grupo sem foto.</summary>
    public string? FotoPath { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    /// <summary>A última mensagem (ou a criação): a ordem da lista.</summary>
    public DateTimeOffset AtividadeEm { get; private set; }

    public bool EhGrupo => ChaveDoPar is null && CampanhaId is null;

    public static Conversa EntreDois(Guid a, Guid b, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        ChaveDoPar = ChaveDe(a, b),
        CreatedAt = agora,
        AtividadeEm = agora,
    };

    public static Conversa Grupo(Guid dono, string nome, DateTimeOffset agora, string? fotoPath = null) => new()
    {
        Id = Guid.CreateVersion7(agora),
        Nome = nome,
        OwnerId = dono,
        FotoPath = fotoPath,
        CreatedAt = agora,
        AtividadeEm = agora,
    };

    public static Conversa DaCampanha(Guid campanhaId, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        CampanhaId = campanhaId,
        CreatedAt = agora,
        AtividadeEm = agora,
    };

    public static string ChaveDe(Guid a, Guid b)
    {
        if (a == b)
        {
            throw new ArgumentException("A conversa precisa de duas pessoas diferentes.", nameof(b));
        }

        return a.CompareTo(b) < 0 ? $"{a:N}{b:N}" : $"{b:N}{a:N}";
    }

    public void Renomear(string nome) => Nome = nome;

    public void TrocarFoto(string? path) => FotoPath = path;

    public void PassarPara(Guid novoDono) => OwnerId = novoDono;

    public void TeveAtividade(DateTimeOffset agora) => AtividadeEm = agora;
}
