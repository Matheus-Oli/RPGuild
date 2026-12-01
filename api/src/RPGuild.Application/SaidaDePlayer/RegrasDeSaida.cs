using FluentValidation;
using RPGuild.Domain.SaidaDePlayer;

namespace RPGuild.Application.SaidaDePlayer;

public static class RegrasDeSaida
{
    public const int MensagemTamanhoMaximo = 500;
    public const int MotivoTamanhoMaximo = 500;

    /// <summary>
    /// Mensagem e motivo são opcionais: vazio (ou só espaços) vira null.
    /// </summary>
    public static string? TextoOpcional(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();

    /// <summary>
    /// O status como fica gravado e sai nas respostas: pending, approved, declined ou canceled.
    /// </summary>
    public static string Texto(this StatusDoPedidoDeSaida status) => status switch
    {
        StatusDoPedidoDeSaida.Pendente => "pending",
        StatusDoPedidoDeSaida.Aprovada => "approved",
        StatusDoPedidoDeSaida.Recusada => "declined",
        _ => "canceled",
    };

    public static StatusDoPedidoDeSaida LerStatus(string texto) => texto switch
    {
        "pending" => StatusDoPedidoDeSaida.Pendente,
        "approved" => StatusDoPedidoDeSaida.Aprovada,
        "declined" => StatusDoPedidoDeSaida.Recusada,
        "canceled" => StatusDoPedidoDeSaida.Cancelada,
        _ => throw new ArgumentException($"Status de pedido de saída desconhecido: \"{texto}\".", nameof(texto)),
    };
}

/// <summary>
/// O que o mestre decide para cada ficha do jogador removido.
/// </summary>
public static class AcoesDaFicha
{
    /// <summary>A ficha passa para o mestre (vira NPC), com o mesmo nome, retrato e dados.</summary>
    public const string Npc = "npc";

    /// <summary>A ficha é excluída, com o retrato.</summary>
    public const string Excluir = "delete";

    public static bool Valida(string? acao) => acao is Npc or Excluir;
}

/// <summary>
/// O que o mestre decide para os documentos do jogador removido.
/// </summary>
public static class DestinosDosDocumentos
{
    /// <summary>Viram do mestre, na pasta "Documentos - ex player {nick}", privados.</summary>
    public const string Integrar = "transfer";

    public const string Excluir = "delete";

    public static bool Valido(string? destino) => destino is Integrar or Excluir;
}

/// <summary>
/// O resultado no aviso nº 15.
/// </summary>
public static class ResultadosDoPedido
{
    public const string Aprovada = "approved";
    public const string Recusada = "declined";
}

public sealed class PedirSaidaRequestValidator : AbstractValidator<PedirSaidaRequest>
{
    public PedirSaidaRequestValidator()
    {
        RuleFor(r => r.Mensagem)
            .Must(mensagem => mensagem is null || mensagem.Trim().Length <= RegrasDeSaida.MensagemTamanhoMaximo)
            .WithMessage($"A mensagem pode ter no máximo {RegrasDeSaida.MensagemTamanhoMaximo} caracteres.");
    }
}

public sealed class RecusarPedidoDeSaidaRequestValidator : AbstractValidator<RecusarPedidoDeSaidaRequest>
{
    public RecusarPedidoDeSaidaRequestValidator()
    {
        RuleFor(r => r.Motivo)
            .Must(motivo => motivo is null || motivo.Trim().Length <= RegrasDeSaida.MotivoTamanhoMaximo)
            .WithMessage($"O motivo pode ter no máximo {RegrasDeSaida.MotivoTamanhoMaximo} caracteres.");
    }
}

public sealed class RemoverJogadorRequestValidator : AbstractValidator<RemoverJogadorRequest>
{
    public RemoverJogadorRequestValidator()
    {
        RuleFor(r => r.Fichas)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Informe o que fazer com cada ficha do jogador (a lista pode ser vazia).")
            .Must(fichas => fichas!.Select(f => f?.Id).Distinct().Count() == fichas!.Count).WithMessage("A lista tem ficha repetida.");
        RuleForEach(r => r.Fichas)
            .Must(f => f is not null && AcoesDaFicha.Valida(f.Acao))
            .WithMessage($"A ação de cada ficha precisa ser {AcoesDaFicha.Npc} ou {AcoesDaFicha.Excluir}.");
        RuleFor(r => r.Docs)
            .Must(DestinosDosDocumentos.Valido)
            .WithMessage($"Informe o que fazer com os documentos: {DestinosDosDocumentos.Integrar} ou {DestinosDosDocumentos.Excluir}.");
    }
}
