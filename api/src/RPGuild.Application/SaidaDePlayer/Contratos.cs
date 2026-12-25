using RPGuild.Application.Campanhas;

namespace RPGuild.Application.SaidaDePlayer;

/// <param name="Mensagem">Opcional, até 500 caracteres; vazia vira null.</param>
public sealed record PedirSaidaRequest(string? Mensagem);

/// <param name="Motivo">Opcional, até 500 caracteres; vazio vira null. Vai para o jogador no aviso nº 15.</param>
public sealed record RecusarPedidoDeSaidaRequest(string? Motivo);

/// <param name="Acao">npc (a ficha passa para o mestre) ou excluir.</param>
public sealed record FichaNaRemocaoRequest(Guid Id, string Acao);

/// <param name="Fichas">Cada ficha atual do jogador na campanha, exatamente uma vez.</param>
/// <param name="Docs">integrar (viram do mestre, privados, na pasta "Documentos - ex player {nick}") ou excluir.</param>
public sealed record RemoverJogadorRequest(IReadOnlyList<FichaNaRemocaoRequest>? Fichas, string? Docs);

/// <summary>
/// Um pedido pendente na lista do mestre. Nunca leva e-mail.
/// </summary>
public sealed record PedidoDeSaidaNaListaResponse(Guid Id, PessoaDaCampanhaResponse Jogador, string? Mensagem, DateTimeOffset CriadoEm);

public sealed record FichaNaPreviaResponse(Guid Id, string Nome, string? RetratoUrl, DateTimeOffset AtualizadoEm, bool Pronta);

/// <summary>
/// O que a remoção vai mexer, sem gravar nada.
/// </summary>
/// <param name="PedidoPendente">O pedido de saída pendente do jogador, ou null (o mestre remove direto).</param>
/// <param name="Documentos">Os documentos do jogador na campanha (privados e públicos).</param>
/// <param name="SessoesFuturas">Sessões agendadas que ainda não passaram em que o jogador é convidado.</param>
public sealed record PreviaDaRemocaoResponse(
    PessoaDaCampanhaResponse Jogador,
    PedidoDeSaidaResponse? PedidoPendente,
    IReadOnlyList<FichaNaPreviaResponse> Fichas,
    int Documentos,
    int SessoesFuturas);

/// <summary>
/// Pedido pendente com o jogador, como está guardado.
/// </summary>
public sealed record PedidoComJogador(Guid Id, PessoaGuardada Jogador, string? Mensagem, DateTimeOffset CriadoEm);
