using RPGuild.Application.Rolagens;
using RPGuild.Application.Sessoes;
using RPGuild.Domain.Campanhas;
using System.Text.Json.Serialization;

namespace RPGuild.Application.Campanhas;

public sealed record SistemaDaCampanhaResponse(string Slug, string Nome);

/// <summary>
/// Mestre ou jogador nas respostas de campanha. Nunca leva e-mail.
/// </summary>
public sealed record PessoaDaCampanhaResponse(Guid UserId, string Nome, string Nick, string? AvatarUrl);

/// <summary>
/// A próxima sessão agendada que ainda não passou, no card.
/// </summary>
public sealed record ProximaSessaoResponse(Guid Id, string Titulo, DateTimeOffset Inicio, DateTimeOffset Fim);

public sealed record ConvidadoDaProximaResponse(Guid UserId, string Nome, string Nick, string? AvatarUrl, string Status);

/// <summary>
/// A próxima sessão no detalhe da campanha, com as respostas.
/// </summary>
public sealed record ProximaSessaoDetalheResponse(
    Guid Id,
    string Titulo,
    DateTimeOffset Inicio,
    DateTimeOffset Fim,
    int DuracaoMin,
    ContagemDeRespostasResponse Contagem,
    IReadOnlyList<ConvidadoDaProximaResponse> Convidados);

/// <param name="Papel">"gm" ou "player": o papel de quem pediu.</param>
/// <param name="ProximaSessao">A próxima sessão agendada que ainda não passou, ou null.</param>
public sealed record CampanhaCardResponse(
    Guid Id,
    string Nome,
    SistemaDaCampanhaResponse Sistema,
    string Papel,
    string? CapaUrl,
    PessoaDaCampanhaResponse Mestre,
    IReadOnlyList<PessoaDaCampanhaResponse> Jogadores,
    ProximaSessaoResponse? ProximaSessao);

/// <param name="SessoesJogadas">Sessões passadas e não canceladas.</param>
/// <param name="HorasDeMesa">Soma das durações das sessões jogadas, em horas, com 1 casa decimal.</param>
/// <param name="Documentos">Os documentos que quem pede vê: o mestre, todos; o jogador, os dele mais os públicos dos outros.</param>
public sealed record EstatisticasDaCampanhaResponse(int SessoesJogadas, double HorasDeMesa, int Documentos);

/// <summary>
/// A última sessão jogada.
/// </summary>
/// <param name="Resumo">O "Onde paramos" escrito pelo mestre, ou null.</param>
public sealed record OndeParamosResponse(Guid SessionId, string Titulo, DateTimeOffset Inicio, string? Resumo);

/// <summary>
/// O documento marcado como diário da campanha (o link "Ler o diário da campanha").
/// </summary>
public sealed record DiarioDaCampanhaResponse(Guid Id, string Titulo);

/// <param name="Total">Sessões jogadas em que o jogador foi convidado.</param>
/// <param name="Foi">Dessas, as em que a resposta dele é vou.</param>
public sealed record PresencaResponse(int Foi, int Total);

/// <param name="Descricao">A descrição da rolagem; sem descrição, a fórmula como foi enviada.</param>
public sealed record UltimaRolagemResponse(string Descricao, int Total, DateTimeOffset CriadaEm);

/// <summary>
/// Os campos do card, mais os da visão geral.
/// </summary>
/// <param name="Diario">O documento marcado como diário da campanha (o link "Ler o diário da campanha"), ou null.</param>
/// <param name="MeuPedidoDeSaida">O pedido de saída pendente de quem pediu, ou null (sempre null para o mestre).</param>
/// <param name="Bandeja">O modo da bandeja, quem está com ela aberta e o pedido de teste aberto (a CD só para o mestre).</param>
/// <param name="OpcoesDeRegras">As regras da mesa (rolar atributos, rolar PV), para qualquer membro. O card da grade não leva.</param>
public sealed record CampanhaDetalheResponse(
    Guid Id,
    string Nome,
    SistemaDaCampanhaResponse Sistema,
    string Papel,
    string? CapaUrl,
    PessoaDaCampanhaResponse Mestre,
    IReadOnlyList<PessoaDaCampanhaResponse> Jogadores,
    ProximaSessaoDetalheResponse? ProximaSessao,
    string? Descricao,
    string? BannerUrl,
    DateTimeOffset CriadaEm,
    EstatisticasDaCampanhaResponse Estatisticas,
    OndeParamosResponse? OndeParamos,
    [property: JsonPropertyName("journal")] DiarioDaCampanhaResponse? Diario,
    IReadOnlyList<AtividadeResponse> AtividadeRecente,
    PedidoDeSaidaResponse? MeuPedidoDeSaida,
    BandejaDaCampanhaResponse Bandeja,
    OpcoesDeRegrasResponse OpcoesDeRegras);

public sealed record OpcoesDeRegrasResponse(
    bool PermitirAtributosRolados,
    bool PermitirPvRolado,
    IReadOnlyList<string> RegrasOpcionais,
    bool PermitirRolagensEscondidas,
    string? Epoca = null,
    DateTimeOffset? FaseDeDesenvolvimento = null)
{
    public static OpcoesDeRegrasResponse De(OpcoesDeRegras opcoes) =>
        new(
            opcoes.PermitirAtributosRolados,
            opcoes.PermitirPvRolado,
            [.. opcoes.RegrasOpcionais],
            opcoes.PermitirRolagensEscondidas,
            opcoes.Epoca,
            opcoes.FaseDeDesenvolvimento);
}

/// <param name="EntrouEm">Para o mestre, a criação da campanha.</param>
/// <param name="Ficha">Sempre null por enquanto (classe, nível e PV dependem da estrutura dos dados, no módulo Conteúdo D&amp;D).</param>
/// <param name="Presenca">Só nos jogadores; null no mestre.</param>
/// <param name="UltimaRolagem">A última rolagem pública do membro na campanha (dos últimos 7 dias), ou null.</param>
public sealed record MembroDaCampanhaResponse(
    Guid UserId,
    string Nome,
    string Nick,
    string? AvatarUrl,
    string Papel,
    DateTimeOffset EntrouEm,
    object? Ficha,
    PresencaResponse? Presenca,
    UltimaRolagemResponse? UltimaRolagem)
{
    /// <summary>
    /// O membro como sai no GET /campaigns/{id}/members e no MemberChanged.
    /// </summary>
    public static MembroDaCampanhaResponse De(
        PessoaGuardada pessoa,
        string papel,
        DateTimeOffset entrouEm,
        PresencaResponse? presenca,
        UltimaRolagemResponse? ultimaRolagem,
        Func<string?, string?> url) =>
        // TODO(conteudo-dnd): classe, nível e PV da ficha do jogador, que dependem da estrutura dos dados da ficha.
        new(pessoa.Id, pessoa.Nome, pessoa.Nick, url(pessoa.AvatarPath), papel, entrouEm, Ficha: null, presenca, ultimaRolagem);
}

public static class PapeisNaCampanha
{
    public const string Mestre = "gm";
    public const string Jogador = "player";
}

/// <summary>
/// Uma pessoa como está guardada (o avatar ainda é o path no storage).
/// </summary>
public sealed record PessoaGuardada(Guid Id, string Nome, string Nick, string? AvatarPath, string? CorDoDado = null);

public sealed record JogadorGuardado(PessoaGuardada Pessoa, DateTimeOffset EntrouEm);

/// <summary>
/// A campanha com o sistema, o mestre e os jogadores (do que entrou primeiro para o último).
/// </summary>
public sealed record CampanhaGuardada(Campanha Campanha, SistemaDeJogo Sistema, PessoaGuardada Mestre, IReadOnlyList<JogadorGuardado> Jogadores);
