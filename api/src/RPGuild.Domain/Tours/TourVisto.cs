namespace RPGuild.Domain.Tours;

/// <summary>
/// Um tour que o usuário já viu, com a versão vista. Há uma linha só por usuário e tour.
/// </summary>
public sealed class TourVisto
{
    private TourVisto()
    {
    }

    public Guid UserId { get; private set; }

    /// <summary>
    /// Um dos nomes de <see cref="Tours.Tour.Todos"/>.
    /// </summary>
    public string Tour { get; private set; } = null!;

    public int Versao { get; private set; }

    public DateTimeOffset VistoEm { get; private set; }
}
