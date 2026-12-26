using FluentValidation;
using RPGuild.Application.Contas;

namespace RPGuild.Application.Campanhas;

/// <param name="Sistema">Slug do sistema (ex.: "dnd2024"); precisa estar ativo. Não muda depois de criada.</param>
/// <param name="CapaPath">Path devolvido pelo POST /api/uploads/sign (tipo "cover"), na pasta do usuário.</param>
/// <param name="BannerPath">Path devolvido pelo POST /api/uploads/sign (tipo "banner"), na pasta do usuário.</param>
/// <param name="Convidados">Amigos convidados já na criação (opcional). Os convites saem com a campanha, ou nada é criado.</param>
public sealed record CriarCampanhaRequest(
    string Nome, string? Descricao, string Sistema, string? CapaPath, string? BannerPath, IReadOnlyList<Guid>? Convidados = null);

/// <summary>
/// Não tem sistema: ele não muda depois de criada. Capa ou banner null remove a imagem.
/// </summary>
public sealed record EditarCampanhaRequest(string Nome, string? Descricao, string? CapaPath, string? BannerPath);

/// <param name="PermitirAtributosRolados">Obrigatório.</param>
/// <param name="PermitirPvRolado">Obrigatório.</param>
/// <param name="RegrasOpcionais">Obrigatória (pode ser vazia): até 20 textos de até 50 caracteres, sem repetir. Os valores não são conferidos.</param>
/// <param name="PermitirRolagensEscondidas">Opcional: sem ele, fica como está.</param>
/// <param name="Epoca">Opcional: sem ele, fica como está. Um de <see cref="RegrasDeCampanha.Epocas"/>.</param>
public sealed record MudarOpcoesDeRegrasRequest(
    bool? PermitirAtributosRolados,
    bool? PermitirPvRolado,
    IReadOnlyList<string>? RegrasOpcionais,
    bool? PermitirRolagensEscondidas = null,
    string? Epoca = null);

/// <param name="AvatarPath">Path devolvido pelo POST /api/uploads/sign (tipo "avatar"), na pasta do usuário, ou null para voltar à foto do perfil.</param>
public sealed record TrocarFotoNaCampanhaRequest(string? AvatarPath);

/// <param name="Aberta">Obrigatório: true abre a fase de desenvolvimento para a mesa (de novo, se já estava aberta); false
/// fecha.</param>
public sealed record FaseDeDesenvolvimentoRequest(bool? Aberta);

/// <param name="CampaignIds">Todas as campanhas do usuário, na ordem da grade.</param>
public sealed record OrdenarCampanhasRequest(IReadOnlyList<Guid> CampaignIds);

/// <param name="ConfirmacaoNome">O nome da campanha, igual.</param>
/// <param name="ConfirmacaoFrase">A frase "desejo excluir a campanha", igual.</param>
public sealed record ExcluirCampanhaRequest(string ConfirmacaoNome, string ConfirmacaoFrase);

public static class RegrasDeCampanha
{
    public const int NomeTamanhoMaximo = 80;
    public const int DescricaoTamanhoMaximo = 2000;
    public const int ImagemPathTamanhoMaximo = 500;
    public const int RegrasOpcionaisMaximo = 20;

    /// <summary>
    /// As épocas do Call of Cthulhu: anos 1920 (a padrão) e era moderna.
    /// </summary>
    public static readonly IReadOnlyList<string> Epocas = ["1920s", "modern"];
    public const int RegraOpcionalTamanhoMaximo = 50;

    public static IRuleBuilderOptions<T, string> NomeDaCampanha<T>(this IRuleBuilder<T, string> regra) => regra
        .Must(nome => !string.IsNullOrWhiteSpace(nome)).WithMessage("Informe o nome da campanha.")
        .MaximumLength(NomeTamanhoMaximo).WithMessage($"O nome pode ter no máximo {NomeTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, string?> DescricaoDaCampanha<T>(this IRuleBuilder<T, string?> regra) => regra
        .MaximumLength(DescricaoTamanhoMaximo).WithMessage($"A descrição pode ter no máximo {DescricaoTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, string?> ImagemDaCampanha<T>(this IRuleBuilder<T, string?> regra) => regra
        .MaximumLength(ImagemPathTamanhoMaximo).WithMessage($"O caminho da imagem pode ter no máximo {ImagemPathTamanhoMaximo} caracteres.");

    public static IRuleBuilderOptions<T, TLista> SemRepetidos<T, TLista>(this IRuleBuilder<T, TLista> regra)
        where TLista : IReadOnlyCollection<Guid>? => regra
        .Must(ids => ids is null || ids.Distinct().Count() == ids.Count).WithMessage("A lista tem usuário repetido.");
}

public sealed class CriarCampanhaRequestValidator : AbstractValidator<CriarCampanhaRequest>
{
    public CriarCampanhaRequestValidator()
    {
        RuleFor(r => r.Nome).NomeDaCampanha();
        RuleFor(r => r.Descricao).DescricaoDaCampanha();
        RuleFor(r => r.Sistema).NotEmpty().WithMessage("Informe o sistema.");
        RuleFor(r => r.CapaPath).ImagemDaCampanha();
        RuleFor(r => r.BannerPath).ImagemDaCampanha();
        RuleFor(r => r.Convidados).SemRepetidos();
    }
}

public sealed class EditarCampanhaRequestValidator : AbstractValidator<EditarCampanhaRequest>
{
    public EditarCampanhaRequestValidator()
    {
        RuleFor(r => r.Nome).NomeDaCampanha();
        RuleFor(r => r.Descricao).DescricaoDaCampanha();
        RuleFor(r => r.CapaPath).ImagemDaCampanha();
        RuleFor(r => r.BannerPath).ImagemDaCampanha();
    }
}

/// <summary>
/// Formato da lista. Se ela tem exatamente as campanhas do usuário, só o caso de uso sabe.
/// </summary>
public sealed class OrdenarCampanhasRequestValidator : AbstractValidator<OrdenarCampanhasRequest>
{
    public OrdenarCampanhasRequestValidator()
    {
        RuleFor(r => r.CampaignIds)
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage("Informe as campanhas na ordem da grade.")
            .Must(ids => ids.Distinct().Count() == ids.Count).WithMessage("A lista tem campanha repetida.");
    }
}

public sealed class MudarOpcoesDeRegrasRequestValidator : AbstractValidator<MudarOpcoesDeRegrasRequest>
{
    public MudarOpcoesDeRegrasRequestValidator()
    {
        RuleFor(r => r.PermitirAtributosRolados).NotNull().WithMessage("Informe se os atributos podem ser rolados.");
        RuleFor(r => r.PermitirPvRolado).NotNull().WithMessage("Informe se o PV pode ser rolado.");
        RuleFor(r => r.Epoca)
            .Must(epoca => epoca is null || RegrasDeCampanha.Epocas.Contains(epoca))
            .WithMessage($"A época precisa ser uma destas: {string.Join(", ", RegrasDeCampanha.Epocas)}.");
        RuleFor(r => r.RegrasOpcionais)
            .NotNull().WithMessage("Informe as regras opcionais (pode ser uma lista vazia).")
            .Must(regras => regras is null || regras.Count <= RegrasDeCampanha.RegrasOpcionaisMaximo)
            .WithMessage($"Use no máximo {RegrasDeCampanha.RegrasOpcionaisMaximo} regras opcionais.")
            .Must(regras => regras is null || regras.Select(r => r?.Trim()).Distinct().Count() == regras.Count)
            .WithMessage("A lista tem regra opcional repetida.");
        RuleForEach(r => r.RegrasOpcionais)
            .Must(regra => !string.IsNullOrWhiteSpace(regra)).WithMessage("A regra opcional não pode ser vazia.")
            .Must(regra => regra is null || regra.Trim().Length <= RegrasDeCampanha.RegraOpcionalTamanhoMaximo)
            .WithMessage($"A regra opcional pode ter no máximo {RegrasDeCampanha.RegraOpcionalTamanhoMaximo} caracteres.");
    }
}

public sealed class TrocarFotoNaCampanhaRequestValidator : AbstractValidator<TrocarFotoNaCampanhaRequest>
{
    public TrocarFotoNaCampanhaRequestValidator()
    {
        RuleFor(r => r.AvatarPath)
            .MaximumLength(RegrasDeConta.AvatarPathTamanhoMaximo)
            .WithMessage($"O caminho da foto pode ter no máximo {RegrasDeConta.AvatarPathTamanhoMaximo} caracteres.");
    }
}

public sealed class FaseDeDesenvolvimentoRequestValidator : AbstractValidator<FaseDeDesenvolvimentoRequest>
{
    public FaseDeDesenvolvimentoRequestValidator()
    {
        RuleFor(r => r.Aberta).NotNull().WithMessage("Informe se a fase de desenvolvimento abre ou fecha.");
    }
}

public sealed class ExcluirCampanhaRequestValidator : AbstractValidator<ExcluirCampanhaRequest>
{
    public ExcluirCampanhaRequestValidator()
    {
        RuleFor(r => r.ConfirmacaoNome)
            .Must(texto => !string.IsNullOrWhiteSpace(texto)).WithMessage("Digite o nome da campanha para confirmar.");
        RuleFor(r => r.ConfirmacaoFrase)
            .Must(texto => !string.IsNullOrWhiteSpace(texto)).WithMessage("Digite a frase de confirmação.");
    }
}
