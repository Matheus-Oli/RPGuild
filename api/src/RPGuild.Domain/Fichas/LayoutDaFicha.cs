namespace RPGuild.Domain.Fichas;

/// <summary>
/// Como um usuário organizou os cards de uma ficha ("Organizar ficha"). Cada usuário que vê a ficha (dono ou mestre)
/// tem o seu; sem linha, vale o layout padrão do front. <see cref="Layout"/> é um objeto JSON livre, definido pelo front.
/// </summary>
public sealed class LayoutDaFicha
{
    private LayoutDaFicha()
    {
    }

    public Guid UserId { get; private set; }

    public Guid CharacterId { get; private set; }

    public string Layout { get; private set; } = "{}";

    public DateTimeOffset UpdatedAt { get; private set; }
}
