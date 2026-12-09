using System.Text.Json.Serialization;
using FluentValidation;
using RPGuild.Application.Campanhas;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

/// <param name="Modo">"free", "only_on_request" ou "paused".</param>
public sealed record MudarModoDaBandejaRequest(string Modo);

public sealed class MudarModoDaBandejaRequestValidator : AbstractValidator<MudarModoDaBandejaRequest>
{
    public MudarModoDaBandejaRequestValidator()
    {
        RuleFor(r => r.Modo)
            .Must(modo => RegrasDaBandeja.Modo(modo) is not null)
            .WithMessage("O modo precisa ser \"free\", \"only_on_request\" ou \"paused\".");
    }
}

public sealed record ModoDaBandejaResponse(string Modo);

/// <param name="Tipo">"skill", "ability", "saving_throw" ou "initiative".</param>
/// <param name="Chave">Ex.: "percepcao". A resposta precisa vir com o mesmo tipo e chave.</param>
/// <param name="Rotulo">O que aparece no card: "Percepção".</param>
public sealed record TesteDoPedidoRequest(string Tipo, string Chave, string Rotulo);

/// <param name="UserIds">Os jogadores chamados (pelo menos 1).</param>
/// <param name="Cd">A classe de dificuldade, que só o mestre vê.</param>
/// <param name="Cego">Teste cego: as respostas saem cegas, e nem o mestre vê o valor até quem rolou revelar.</param>
public sealed record CriarPedidoDeTesteRequest(TesteDoPedidoRequest Teste, IReadOnlyList<Guid> UserIds, int? Cd, bool? Cego = null);

public sealed class CriarPedidoDeTesteRequestValidator : AbstractValidator<CriarPedidoDeTesteRequest>
{
    public CriarPedidoDeTesteRequestValidator()
    {
        RuleFor(r => r.Teste).NotNull().WithMessage("Informe o teste.");
        When(r => r.Teste is not null, () =>
        {
            RuleFor(r => r.Teste.Tipo)
                .Must(tipo => RegrasDaBandeja.TiposDeTeste.Contains(tipo))
                .WithMessage("O tipo do teste precisa ser \"skill\", \"ability\", \"saving_throw\" ou \"initiative\".");
            RuleFor(r => r.Teste.Chave)
                .Must(chave => !string.IsNullOrWhiteSpace(chave)).WithMessage("Informe a chave do teste.")
                .Must(chave => chave is null || chave.Trim().Length <= RegrasDaBandeja.ChaveDoTesteTamanhoMaximo)
                .WithMessage($"A chave do teste pode ter no máximo {RegrasDaBandeja.ChaveDoTesteTamanhoMaximo} caracteres.");
            RuleFor(r => r.Teste.Rotulo)
                .Must(rotulo => !string.IsNullOrWhiteSpace(rotulo)).WithMessage("Informe o rótulo do teste.")
                .Must(rotulo => rotulo is null || rotulo.Trim().Length <= RegrasDaBandeja.RotuloDoTesteTamanhoMaximo)
                .WithMessage($"O rótulo do teste pode ter no máximo {RegrasDaBandeja.RotuloDoTesteTamanhoMaximo} caracteres.");
        });

        RuleFor(r => r.UserIds)
            .Must(ids => ids is { Count: > 0 }).WithMessage("Chame pelo menos um jogador.");

        RuleFor(r => r.Cd)
            .InclusiveBetween(RegrasDaBandeja.CdMinima, RegrasDaBandeja.CdMaxima)
            .WithMessage($"A CD vai de {RegrasDaBandeja.CdMinima} a {RegrasDaBandeja.CdMaxima}.");
    }
}

public sealed record TesteDoPedidoResponse(string Tipo, string Chave, string Rotulo);

/// <param name="Total">Null quando quem recebe não pode ver o valor (resposta escondida ou cega, ainda não revelada).</param>
public sealed record RolagemDoChamadoResponse(Guid Id, int? Total);

/// <param name="Rolagem">Null enquanto não rolou.</param>
/// <param name="Sucesso">Só para o mestre, com CD e depois de rolar: total ≥ CD. Os jogadores nunca recebem.</param>
public sealed record ChamadoResponse(
    Guid UserId,
    string Nome,
    string Nick,
    string? AvatarUrl,
    RolagemDoChamadoResponse? Rolagem,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] bool? Sucesso);

/// <summary>
/// O mesmo formato nas respostas, no detalhe da campanha, no feed e no RollRequestChanged. <c>cd</c> e <c>sucesso</c> só
/// existem na versão do mestre.
/// </summary>
/// <param name="Status">"open" ou "closed".</param>
/// <param name="Cd">Só para o mestre.</param>
/// <param name="Cego">Teste cego: nem o mestre vê os valores das respostas até quem rolou revelar.</param>
public sealed record PedidoDeTesteResponse(
    Guid Id,
    TesteDoPedidoResponse Teste,
    string Status,
    IReadOnlyList<ChamadoResponse> Chamados,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Cd,
    bool Cego,
    DateTimeOffset CriadoEm,
    DateTimeOffset? EncerradoEm);

/// <summary>
/// A bandeja no detalhe da campanha.
/// </summary>
/// <param name="Modo">"free", "only_on_request" ou "paused".</param>
/// <param name="AbertaPor">Quem está com a bandeja aberta agora.</param>
/// <param name="Pedido">O pedido de teste aberto, ou null.</param>
public sealed record BandejaDaCampanhaResponse(string Modo, IReadOnlyList<PessoaDaCampanhaResponse> AbertaPor, PedidoDeTesteResponse? Pedido);

/// <summary>
/// Uma linha do histórico curto: uma rolagem ou um pedido encerrado.
/// </summary>
/// <param name="Tipo">"roll" ou "roll_request".</param>
public sealed record ItemDoFeedResponse(
    string Tipo,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] RolagemResponse? Rolagem,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] PedidoDeTesteResponse? Pedido)
{
    public const string TipoRolagem = "roll";
    public const string TipoPedido = "roll_request";
}

/// <summary>
/// Um pedido como está guardado, com as pessoas chamadas (o avatar ainda é o path) e o total de cada rolagem.
/// </summary>
public sealed record PedidoGuardado(
    PedidoDeTeste Pedido, IReadOnlyDictionary<Guid, PessoaGuardada> Pessoas, IReadOnlyDictionary<Guid, TotalDoChamado> Totais);

/// <summary>
/// O total da rolagem de um chamado, com o que decide quem pode vê-lo.
/// </summary>
public sealed record TotalDoChamado(int Total, VisibilidadeDaRolagem Visibilidade, bool Revelada);
