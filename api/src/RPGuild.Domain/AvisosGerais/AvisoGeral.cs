namespace RPGuild.Domain.AvisosGerais;

/// <summary>
/// Um recado da administração para todas as contas: abre em pop-up uma vez para cada pessoa e fica no sininho.
/// </summary>
public sealed class AvisoGeral
{
    public const int TituloTamanhoMaximo = 80;
    public const int TextoTamanhoMaximo = 1000;

    /// <summary>
    /// Depois disso o pop-up não abre mais para quem ainda não entrou.
    /// </summary>
    public static readonly TimeSpan ValidadeDoPopUp = TimeSpan.FromDays(30);

    private AvisoGeral()
    {
    }

    public Guid Id { get; private set; }

    public string Titulo { get; private set; } = string.Empty;

    public string Texto { get; private set; } = string.Empty;

    /// <summary>
    /// Quando ele deve sair.
    /// </summary>
    public DateTimeOffset PublicarEm { get; private set; }

    /// <summary>
    /// Quando ele saiu de fato. Null: ainda está agendado.
    /// </summary>
    public DateTimeOffset? PublicadoEm { get; private set; }

    /// <summary>
    /// Fora do ar: ninguém mais vê. Continua na lista da administração.
    /// </summary>
    public DateTimeOffset? RetiradoEm { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static AvisoGeral Criar(string titulo, string texto, DateTimeOffset publicarEm, DateTimeOffset agora) => new()
    {
        Id = Guid.CreateVersion7(agora),
        Titulo = titulo,
        Texto = texto,
        PublicarEm = publicarEm,
        CreatedAt = agora,
    };

    /// <param name="publicarEm">Só muda num aviso que ainda não saiu.</param>
    public void Editar(string titulo, string texto, DateTimeOffset? publicarEm)
    {
        Titulo = titulo;
        Texto = texto;
        if (PublicadoEm is null && publicarEm is { } quando)
        {
            PublicarEm = quando;
        }
    }

    public void Retirar(DateTimeOffset agora) => RetiradoEm ??= agora;
}

/// <summary>
/// A pessoa fechou o pop-up: ele não abre de novo para ela.
/// </summary>
public sealed class LeituraDoAviso
{
    private LeituraDoAviso()
    {
    }

    public LeituraDoAviso(Guid avisoId, Guid userId, DateTimeOffset lidoEm)
    {
        AvisoId = avisoId;
        UserId = userId;
        LidoEm = lidoEm;
    }

    public Guid AvisoId { get; private set; }

    public Guid UserId { get; private set; }

    public DateTimeOffset LidoEm { get; private set; }
}
