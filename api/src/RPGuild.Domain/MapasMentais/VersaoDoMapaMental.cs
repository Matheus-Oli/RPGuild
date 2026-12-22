namespace RPGuild.Domain.MapasMentais;

/// <summary>
/// Como o mapa mental estava num momento, para poder voltar. Não muda depois de guardada.
/// </summary>
public sealed class VersaoDoMapaMental
{
    private VersaoDoMapaMental()
    {
    }

    public Guid Id { get; private set; }

    public Guid MapaId { get; private set; }

    public string Conteudo { get; private set; } = "{}";

    /// <summary>
    /// Quem tinha feito a última mudança, com o nome da época. Null num mapa de antes do histórico.
    /// </summary>
    public string? AutorNome { get; private set; }

    /// <summary>
    /// Quando o mapa tinha ficado assim.
    /// </summary>
    public DateTimeOffset MudadoEm { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static VersaoDoMapaMental De(MapaMental mapa, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        MapaId = mapa.Id,
        Conteudo = mapa.Conteudo,
        AutorNome = mapa.UltimoEditorNome,
        MudadoEm = mapa.UpdatedAt,
        CreatedAt = agora,
    };
}
