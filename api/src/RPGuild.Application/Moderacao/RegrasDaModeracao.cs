using FluentValidation;
using RPGuild.Application.Comum;
using RPGuild.Domain.Moderacao;

namespace RPGuild.Application.Moderacao;

public static class RegrasDaModeracao
{
    public const int PorPagina = 30;
    public const int MaximoDePaginas = 1000;

    /// <summary>
    /// Criações denunciadas por vez: ao resolver, as próximas aparecem.
    /// </summary>
    public const int MaximoDeAbertas = 100;
}

public static class ErrosDaModeracao
{
    public static readonly Erro DenunciaDaPropria = new(
        TipoErro.Conflito, "A criação é sua", "Se não quer mais que ela apareça, deixe privada ou apague.");

    public static readonly Erro JaDenunciada = new(
        TipoErro.Conflito, "Você já denunciou", "A administração já recebeu a sua denúncia desta criação.");

    public static readonly Erro SemDenunciasAbertas = new(
        TipoErro.NaoEncontrado, "Nada para resolver", "O autor apagou a criação, ou as denúncias dela já foram resolvidas.");

    public static readonly Erro DecisaoNaoEncontrada = new(
        TipoErro.NaoEncontrado, "Decisão não encontrada", "O link está errado, ou a decisão é sobre a criação de outra conta.");

    public static readonly Erro JaContestada = new(
        TipoErro.Conflito, "Você já contestou", "Cada decisão pode ser contestada uma vez.");

    public static readonly Erro SemContestacaoAberta = new(
        TipoErro.Conflito, "Nada para responder", "Não há contestação esperando resposta nesta decisão.");
}

public sealed class DenunciarRequestValidator : AbstractValidator<DenunciarRequest>
{
    public DenunciarRequestValidator()
    {
        RuleFor(r => r.Motivo).Must(m => m is not null && MotivosDaDenuncia.Todos.Contains(m)).WithMessage("Escolha o motivo.");
        RuleFor(r => r.Texto).MaximumLength(Denuncia.TextoTamanhoMaximo)
            .WithMessage($"Escreva até {Denuncia.TextoTamanhoMaximo} caracteres.");
    }
}

public sealed class DecidirRequestValidator : AbstractValidator<DecidirRequest>
{
    public DecidirRequestValidator()
    {
        RuleFor(r => r.Acao).Must(a => a is not null && AcoesDaDecisao.Todas.Contains(a)).WithMessage("Escolha o que fazer.");
        When(r => r.Acao != AcoesDaDecisao.Ignorar, () =>
        {
            RuleFor(r => r.Motivo).Must(m => m is not null && MotivosDaDenuncia.Todos.Contains(m)).WithMessage("Escolha o motivo.");
            RuleFor(r => r.Comentario)
                .Must(c => !string.IsNullOrWhiteSpace(c)).WithMessage("Explique a decisão para o autor.")
                .MaximumLength(DecisaoDaModeracao.ComentarioTamanhoMaximo)
                .WithMessage($"Escreva até {DecisaoDaModeracao.ComentarioTamanhoMaximo} caracteres.");
        });
    }
}

public sealed class ContestarRequestValidator : AbstractValidator<ContestarRequest>
{
    public ContestarRequestValidator() =>
        RuleFor(r => r.Texto)
            .Must(t => !string.IsNullOrWhiteSpace(t)).WithMessage("Escreva por que você não concorda.")
            .MaximumLength(DecisaoDaModeracao.ContestacaoTamanhoMaximo)
            .WithMessage($"Escreva até {DecisaoDaModeracao.ContestacaoTamanhoMaximo} caracteres.");
}

public sealed class ResponderContestacaoRequestValidator : AbstractValidator<ResponderContestacaoRequest>
{
    public ResponderContestacaoRequestValidator()
    {
        RuleFor(r => r.Aceita).NotNull().WithMessage("Escolha se aceita ou recusa.");
        RuleFor(r => r.Comentario).MaximumLength(DecisaoDaModeracao.ComentarioTamanhoMaximo)
            .WithMessage($"Escreva até {DecisaoDaModeracao.ComentarioTamanhoMaximo} caracteres.");
    }
}
