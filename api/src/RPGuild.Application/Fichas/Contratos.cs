using System.Text.Json;
using RPGuild.Application.Campanhas;

namespace RPGuild.Application.Fichas;

/// <param name="RetratoPath">Path devolvido pelo POST /api/uploads/sign (tipo "portrait"), na pasta do usuário.</param>
/// <param name="Dados">Objeto JSON livre; ausente vira {}.</param>
/// <param name="Anotacoes">Objeto JSON livre; ausente vira {}.</param>
/// <param name="Pronta">"Personagem pronto", para um jogador usar. Só o mestre cria.</param>
public sealed record CriarFichaRequest(
    string Nome, string? RetratoPath, JsonElement? Dados, JsonElement? Anotacoes, bool Pronta = false);

/// <param name="ConfirmacaoNome">O nome da ficha, igual.</param>
/// <param name="ConfirmacaoFrase">A frase "desejo excluir a ficha", igual.</param>
public sealed record ExcluirFichaRequest(string ConfirmacaoNome, string ConfirmacaoFrase);

/// <summary>
/// O dono na lista de fichas. Nunca leva e-mail.
/// </summary>
public sealed record DonoNaListaResponse(Guid UserId, string Nome, string Nick);

/// <summary>
/// Um aliado que pode receber o benefício de uma Atividade de Acampamento (Fabula Ultima, passo 14): só ids e nomes.
/// </summary>
public sealed record AliadoResponse(Guid FichaId, string Nome, string DonoNome);

/// <param name="Activity">O id da atividade (a lista que a API aceita está em <c>BeneficiosDeAcampamento</c>).</param>
/// <param name="From">Quem fez a atividade (o nome do personagem), até 60 caracteres.</param>
/// <param name="Note">Um texto curto (a escolha feita), até 200 caracteres.</param>
public sealed record BeneficioDeAcampamentoRequest(string Activity, string From, string? Note);

/// <summary>
/// Um NPC que o jogador pode Estudar (Fabula Ultima, passo 18): só id, nome e retrato. A ficha em si é do mestre.
/// </summary>
/// <param name="Epoch">A época do estudo: sobe quando o NPC escalona ou muda de ficha (Estudar vale de novo).</param>
public sealed record AlvoDeEstudoResponse(Guid Id, string Name, string? PortraitUrl, int Epoch);

/// <param name="Count">Quantos Villains entram (1 a 3; o livro limita a 3 Pontos de Fabula por PJ por cena, p. 103).</param>
public sealed record VilaoEntraRequest(int? Count);

/// <param name="Characters">Quantas fichas de jogador receberam o Ponto de Fabula.</param>
public sealed record VilaoEntrouResponse(int Characters);

/// <param name="Npc">Se o dono é o mestre da campanha.</param>
public sealed record FichaNaListaResponse(
    Guid Id, string Nome, string? RetratoUrl, DonoNaListaResponse Dono, bool Npc, DateTimeOffset AtualizadoEm, bool Pronta);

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
    DateTimeOffset AtualizadoEm,
    bool Pronta);

/// <summary>
/// A ficha com o mestre da campanha (para saber se é NPC e se quem pede é o mestre) e o dono, como estão guardados.
/// </summary>
public sealed record FichaGuardada(Domain.Fichas.Ficha Ficha, Guid MestreId, PessoaGuardada Dono);

/// <summary>
/// Uma linha da lista, como está guardada (o retrato ainda é o path no storage).
/// </summary>
public sealed record FichaDaLista(
    Guid Id, string Nome, string? RetratoPath, PessoaGuardada Dono, bool Npc, DateTimeOffset AtualizadoEm, bool Pronta);

/// <summary>
/// Um parceiro de Poder Zero Combinado (Fabula Ultima, Atlas High Fantasy p. 131): ids, nomes e o Relógio Zero.
/// </summary>
public sealed record ParceiroZeroResponse(Guid FichaId, string Nome, string DonoNome, int Relogio);

/// <param name="PartnerId">A ficha do outro PJ da dupla.</param>
public sealed record PoderZeroCombinadoRequest(Guid PartnerId);

/// <param name="Effect">O número do efeito (o d12 da combinação, 1 a 12).</param>
/// <param name="Option">A escolha do efeito (status, tipo de dano ou atributo), até 20 caracteres.</param>
public sealed record EfeitoDeIguariaRequest(int Effect, string? Option);

/// <param name="From">Quem preparou (o nome do personagem), até 60 caracteres.</param>
/// <param name="Level">O nível de quem preparou (os números de cura e dano mudam no 30).</param>
/// <param name="OverMax">Quem preparou tem Dosagem Precisa: a cura passa do máximo, até 150%.</param>
/// <param name="Effects">Os efeitos da iguaria (1 a 6).</param>
public sealed record IguariaRequest(string From, int Level, bool OverMax, EfeitoDeIguariaRequest[] Effects);

/// <param name="Pronta">False volta a ficha para NPC (e desliga).</param>
/// <param name="Disponivel">Os jogadores veem e podem escolher.</param>
/// <param name="VisivelPara">Os jogadores que veem. Null é a mesa toda.</param>
public sealed record DisponibilizarFichaRequest(bool Pronta, bool Disponivel, IReadOnlyList<Guid>? VisivelPara);

/// <param name="Fichas">Os personagens prontos para ligar ou desligar juntos. Quem vê cada um não muda.</param>
public sealed record LigarProntasRequest(IReadOnlyList<Guid> Fichas, bool Disponivel);

/// <summary>
/// Um personagem pronto na lista. O jogador recebe só os disponíveis para ele (e o que ele já escolheu).
/// </summary>
/// <param name="Resumo">Só a parte dos dados que a linha de resumo usa (classe e nível, ocupação, conceito).</param>
/// <param name="VisivelPara">Só para o mestre; null é a mesa toda.</param>
/// <param name="EscolhidaPor">O jogador que está com a ficha, ou null.</param>
public sealed record PersonagemProntoResponse(
    Guid Id,
    string Nome,
    string? RetratoUrl,
    JsonElement Resumo,
    bool Disponivel,
    IReadOnlyList<Guid>? VisivelPara,
    PessoaDaCampanhaResponse? EscolhidaPor,
    DateTimeOffset AtualizadoEm);

public sealed record ProntaGuardada(Domain.Fichas.Ficha Ficha, PessoaGuardada Dono);
