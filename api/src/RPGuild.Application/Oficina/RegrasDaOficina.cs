using FluentValidation;
using RPGuild.Application.Comum;
using RPGuild.Application.Homebrew;
using RPGuild.Domain.Homebrew;

namespace RPGuild.Application.Oficina;

public static class RegrasDaOficina
{
    public const int MaximoDeItens = 300;
    public const int MaximoDeSalvos = 500;
    public const int PorPagina = 24;
    public const int MaximoDePaginas = 1000;
    public const int BuscaTamanhoMaximo = 60;
}

public static class ErrosDaOficina
{
    public static readonly Erro SistemaInvalido = new(
        TipoErro.Validacao, "Sistema sem oficina", "Escolha um dos sistemas do site.");

    public static readonly Erro TipoDeOutroSistema = new(
        TipoErro.Validacao, "Tipo de outro sistema", "Este tipo de criação não existe neste sistema.");

    public static readonly Erro NaoEncontrado = new(
        TipoErro.NaoEncontrado, "Criação não encontrada", "O autor apagou a criação, ou o link está errado.");

    public static readonly Erro ItensDemais = new(
        TipoErro.Conflito, "Oficina cheia", $"Você já tem {RegrasDaOficina.MaximoDeItens} criações. Apague alguma para criar outra.");

    public static readonly Erro SalvosDemais = new(
        TipoErro.Conflito, "Muitas criações salvas", $"Você já salvou {RegrasDaOficina.MaximoDeSalvos} criações. Tire alguma para salvar outra.");

    public static readonly Erro ItemProprio = new(
        TipoErro.Conflito, "A criação é sua", "Ela já está na sua oficina.");

    public static readonly Erro SalvoNaoEncontrado = new(
        TipoErro.NaoEncontrado, "Criação não encontrada", "Ela não está mais entre as suas salvas.");

    public static readonly Erro AutorApagou = new(
        TipoErro.Conflito, "Não há o que atualizar", "O autor apagou esta criação. A sua cópia continua aqui.");

    public static readonly Erro ForaDoAr = new(
        TipoErro.Conflito, "Esta criação está fora do ar", "A administração tirou esta criação do ar. Você pode contestar a decisão.");

    public static readonly Erro AtualizacaoForaDoAr = new(
        TipoErro.Conflito, "Não há o que atualizar", "Esta criação saiu do ar. A sua cópia continua aqui.");

    public static readonly Erro OutroSistema = new(
        TipoErro.Validacao, "Criação de outro sistema", "Uma das criações não é do sistema da campanha.");
}

public sealed class PublicarItemRequestValidator : AbstractValidator<PublicarItemRequest>
{
    public PublicarItemRequestValidator()
    {
        RuleFor(r => r.Sistema).NotEmpty().WithMessage("Escolha o sistema.");
        RuleFor(r => r.Tipo).Must(t => t is not null && TiposDeCriacao.Todos.Contains(t))
            .WithMessage($"O tipo precisa ser um destes: {string.Join(", ", TiposDeCriacao.Todos)}.");
        RuleFor(r => r.Nome).NomeDaCriacao();
        RuleFor(r => r.Dados).DadosDaCriacao();
        RuleFor(r => r.Publica).NotNull().WithMessage("Informe se é pública ou privada.");
    }
}

public sealed class EditarItemRequestValidator : AbstractValidator<EditarItemRequest>
{
    public EditarItemRequestValidator()
    {
        RuleFor(r => r.Nome).NomeDaCriacao();
        RuleFor(r => r.Dados).DadosDaCriacao();
    }
}

public sealed class VisibilidadeDoItemRequestValidator : AbstractValidator<VisibilidadeDoItemRequest>
{
    public VisibilidadeDoItemRequestValidator() =>
        RuleFor(r => r.Publica).NotNull().WithMessage("Informe se é pública ou privada.");
}

public sealed class LevarDaOficinaRequestValidator : AbstractValidator<LevarDaOficinaRequest>
{
    public LevarDaOficinaRequestValidator() =>
        RuleFor(r => r)
            .Must(r => (r.Itens?.Count ?? 0) + (r.Salvos?.Count ?? 0) is > 0 and <= RegrasDoHomebrew.MaximoNaCampanha)
            .WithName("items")
            .WithMessage($"Escolha de 1 a {RegrasDoHomebrew.MaximoNaCampanha} criações.");
}
