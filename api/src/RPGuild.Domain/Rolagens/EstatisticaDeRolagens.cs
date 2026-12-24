namespace RPGuild.Domain.Rolagens;

/// <summary>
/// Quantas rolagens uma pessoa já fez num sistema, para o perfil. As rolagens são apagadas depois de 7 dias; esta conta
/// fica. Só entra o que a mesa inteira viu: a pública na hora em que é feita, e a escondida, a oculta ou a cega só quando
/// quem rolou revela.
/// </summary>
public sealed class EstatisticaDeRolagens
{
    private EstatisticaDeRolagens()
    {
    }

    public Guid UserId { get; private set; }

    public int SystemId { get; private set; }

    public int Total { get; private set; }

    public int Criticos { get; private set; }

    public int FalhasCriticas { get; private set; }
}
