using System.Text.Json;
using RPGuild.Application.Campanhas;

namespace RPGuild.Application.Fichas;

/// <param name="RetratoPath">Path devolvido pelo POST /api/uploads/sign (tipo "portrait"), na pasta do usuário.</param>
/// <param name="Dados">Objeto JSON livre; ausente vira {}.</param>
/// <param name="Anotacoes">Objeto JSON livre; ausente vira {}.</param>
public sealed record CriarFichaRequest(string Nome, string? RetratoPath, JsonElement? Dados, JsonElement? Anotacoes);

/// <param name="ConfirmacaoNome">O nome da ficha, igual.</param>
/// <param name="ConfirmacaoFrase">A frase "desejo excluir a ficha", igual.</param>
public sealed record ExcluirFichaRequest(string ConfirmacaoNome, string ConfirmacaoFrase);

/// <summary>
/// O dono na lista de fichas. Nunca leva e-mail.
/// </summary>
public sealed record DonoNaListaResponse(Guid UserId, string Nome, string Nick);

/// <param name="Npc">Se o dono é o mestre da campanha.</param>
public sealed record FichaNaListaResponse(
    Guid Id, string Nome, string? RetratoUrl, DonoNaListaResponse Dono, bool Npc, DateTimeOffset AtualizadoEm);

/// <param name="Npc">Se o dono é o mestre da campanha.</param>
/// <param name="PodeEditar">Só o dono edita e exclui.</param>
public sealed record FichaResponse(
    Guid Id,
    Guid CampanhaId,
    string Nome,
    string? RetratoUrl,
    PessoaDaCampanhaResponse Dono,
    bool Npc,
    bool PodeEditar,
    JsonElement Dados,
    JsonElement Anotacoes,
    DateTimeOffset CriadoEm,
    DateTimeOffset AtualizadoEm);

/// <summary>
/// A ficha com o mestre da campanha (para saber se é NPC e se quem pede é o mestre) e o dono, como estão guardados.
/// </summary>
public sealed record FichaGuardada(Domain.Fichas.Ficha Ficha, Guid MestreId, PessoaGuardada Dono);

/// <summary>
/// Uma linha da lista, como está guardada (o retrato ainda é o path no storage).
/// </summary>
public sealed record FichaDaLista(
    Guid Id, string Nome, string? RetratoPath, PessoaGuardada Dono, bool Npc, DateTimeOffset AtualizadoEm);
