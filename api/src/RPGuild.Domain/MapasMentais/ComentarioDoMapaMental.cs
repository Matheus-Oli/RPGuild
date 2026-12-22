namespace RPGuild.Domain.MapasMentais;

/// <summary>
/// Um comentário num item do mapa mental. O item é só um id dentro do conteúdo: apagado, o comentário fica guardado e
/// volta a aparecer se alguém desfizer.
/// </summary>
public sealed class ComentarioDoMapaMental
{
    public const int TextoTamanhoMaximo = 1000;

    private ComentarioDoMapaMental()
    {
    }

    public Guid Id { get; private set; }

    public Guid MapaId { get; private set; }

    public string NoId { get; private set; } = string.Empty;

    /// <summary>
    /// Null depois que o autor exclui a conta.
    /// </summary>
    public Guid? UserId { get; private set; }

    public string AutorNome { get; private set; } = string.Empty;

    public string Texto { get; private set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; private set; }

    public static ComentarioDoMapaMental Criar(
        Guid mapaId, string noId, Guid userId, string autorNome, string texto, DateTimeOffset agora) => new()
        {
            Id = Guid.CreateVersion7(agora),
            MapaId = mapaId,
            NoId = noId,
            UserId = userId,
            AutorNome = autorNome,
            Texto = texto,
            CreatedAt = agora,
        };
}
