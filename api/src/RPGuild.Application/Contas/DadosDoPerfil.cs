namespace RPGuild.Application.Contas;

/// <summary>
/// Perfil como está guardado, com as preferências de cor (null = o padrão do front). A URL pública do avatar é montada no caso de uso, que conhece o storage.
/// </summary>
/// <param name="TemSenha">false para a conta criada pelo Google que ainda não definiu uma senha.</param>
/// <param name="GoogleSubject">Id da conta Google ligada (claim "sub"), ou null.</param>
/// <param name="Bloqueio">O último, mesmo que o prazo já tenha acabado (<see cref="BloqueioDaConta.Vale"/>); null se nunca teve ou foi desfeito.</param>
/// <param name="CriadoEm">Quando a conta foi criada ("No RPGuild desde").</param>
public sealed record DadosDoPerfil(
    Guid Id,
    string Nome,
    string Nick,
    string Email,
    string? AvatarPath,
    string? CorDoDado = null,
    string? CorDaBandeja = null,
    bool TemSenha = true,
    string? GoogleSubject = null,
    DateTimeOffset CriadoEm = default,
    string? DadoPersonalizado = null,
    ApresentacaoDoPerfil? Apresentacao = null,
    IReadOnlyList<string>? DadosSalvos = null,
    bool EhAdministrador = false,
    BloqueioDaConta? Bloqueio = null);
