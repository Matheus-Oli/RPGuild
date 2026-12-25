namespace RPGuild.Domain.Moderacao;

/// <summary>
/// Os motivos de uma denúncia, que são também os que o administrador dá ao autor.
/// </summary>
public static class MotivosDaDenuncia
{
    public const string Copia = "copy";
    public const string Ofensivo = "offensive";
    public const string Spam = "spam";
    public const string Outro = "other";

    public static readonly IReadOnlyList<string> Todos = [Copia, Ofensivo, Spam, Outro];
}

/// <summary>
/// Uma pessoa denunciou uma criação da oficina. Uma por pessoa em cada criação, para sempre. O autor nunca sabe quem foi.
/// </summary>
public sealed class Denuncia
{
    public const int TextoTamanhoMaximo = 500;

    private Denuncia()
    {
    }

    public Guid Id { get; private set; }

    public Guid ItemId { get; private set; }

    /// <summary>
    /// Quem denunciou.
    /// </summary>
    public Guid UserId { get; private set; }

    public string Motivo { get; private set; } = string.Empty;

    public string? Texto { get; private set; }

    /// <summary>
    /// Null: ainda aberta.
    /// </summary>
    public Guid? DecisaoId { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static Denuncia Criar(Guid itemId, Guid userId, string motivo, string? texto, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        ItemId = itemId,
        UserId = userId,
        Motivo = motivo,
        Texto = texto,
        CreatedAt = agora,
    };

    public void Resolver(Guid decisaoId) => DecisaoId = decisaoId;
}
