using RPGuild.Application.Campanhas;
using RPGuild.Domain.Sessoes;

namespace RPGuild.Application.Sessoes;

/// <param name="Descricao">O "recado do mestre". Vazio vira null.</param>
/// <param name="Resumo">O "Onde paramos". Vazio vira null.</param>
/// <param name="Inicio">ISO 8601 com fuso (Z ou ±hh:mm), obrigatório; é gravado em UTC.</param>
/// <param name="Convidados">Jogadores da campanha. Pode ser vazia.</param>
public sealed record CriarSessaoRequest(
    string Titulo, string? Descricao, string? Resumo, string Inicio, int DuracaoMin, IReadOnlyList<Guid>? Convidados)
{
    public DateTimeOffset? InicioComFuso => RegrasDeSessao.LerInstanteComFuso(Inicio);
}

/// <summary>
/// Os convidados mudam no PUT /sessions/{id}/invitees.
/// </summary>
/// <param name="Inicio">ISO 8601 com fuso (Z ou ±hh:mm), obrigatório; é gravado em UTC.</param>
public sealed record EditarSessaoRequest(string Titulo, string? Descricao, string? Resumo, string Inicio, int DuracaoMin)
{
    public DateTimeOffset? InicioComFuso => RegrasDeSessao.LerInstanteComFuso(Inicio);
}

/// <param name="UserIds">A nova lista completa de convidados (jogadores da campanha). Pode ser vazia.</param>
public sealed record MudarConvidadosRequest(IReadOnlyList<Guid> UserIds);

/// <param name="Status">vou, nao_vou ou talvez.</param>
/// <param name="Motivo">Opcional; vazio vira null.</param>
public sealed record ResponderSessaoRequest(string Status, string? Motivo);

/// <param name="From">ISO 8601 com fuso.</param>
/// <param name="To">ISO 8601 com fuso, depois do from, no máximo 62 dias depois.</param>
public sealed record AgendaRequest(string? From, string? To)
{
    public DateTimeOffset? Inicio => RegrasDeSessao.LerInstanteComFuso(From);

    public DateTimeOffset? Fim => RegrasDeSessao.LerInstanteComFuso(To);
}

public sealed record CampanhaDaSessaoResponse(Guid Id, string Nome);

public sealed record MinhaRespostaResponse(string Status, string? Motivo);

/// <summary>
/// Outra sessão de quem pediu que se sobrepõe a esta.
/// </summary>
public sealed record ConflitoResponse(Guid Id, string Titulo, string CampanhaNome, DateTimeOffset Inicio, DateTimeOffset Fim);

/// <summary>
/// Um convidado com a resposta. Nunca leva e-mail.
/// </summary>
public sealed record ConvidadoDaSessaoResponse(
    Guid UserId, string Nome, string Nick, string? AvatarUrl, string Status, string? Motivo, DateTimeOffset? RespondidoEm);

public sealed record ContagemDeRespostasResponse(int Vou, int Talvez, int NaoVou, int Pendente);

/// <summary>
/// O detalhe da sessão, o mesmo formato nas listas, calculado para quem pede.
/// </summary>
/// <param name="Status">agendada ou cancelada.</param>
/// <param name="Passada">O fim (início + duração) já chegou.</param>
/// <param name="MinhaResposta">Null para quem não é convidado (inclusive o mestre).</param>
/// <param name="PodeResponder">Convidado, sessão agendada e que ainda não passou.</param>
/// <param name="ConflitoCom">As sessões de quem pede que se sobrepõem a esta (vazio se ele respondeu nao_vou nesta).</param>
public sealed record SessaoResponse(
    Guid Id,
    CampanhaDaSessaoResponse Campanha,
    string Titulo,
    string? Descricao,
    string? Resumo,
    DateTimeOffset Inicio,
    DateTimeOffset Fim,
    int DuracaoMin,
    string Status,
    bool Passada,
    PessoaDaCampanhaResponse Mestre,
    bool SouMestre,
    MinhaRespostaResponse? MinhaResposta,
    bool PodeResponder,
    IReadOnlyList<ConflitoResponse> ConflitoCom,
    IReadOnlyList<ConvidadoDaSessaoResponse> Convidados,
    ContagemDeRespostasResponse Contagem);

public sealed record ConvidadoGuardado(ConviteDeSessao Convite, PessoaGuardada Pessoa);

/// <summary>
/// A sessão com a campanha, o mestre e os convidados (com a resposta), como estão guardados.
/// </summary>
public sealed record SessaoGuardada(Sessao Sessao, string CampanhaNome, PessoaGuardada Mestre, IReadOnlyList<ConvidadoGuardado> Convidados)
{
    public ConvidadoGuardado? Convidado(Guid userId) => Convidados.SingleOrDefault(c => c.Pessoa.Id == userId);
}

/// <summary>
/// Uma sessão agendada de alguém, só com o necessário para calcular conflitos.
/// </summary>
public sealed record SessaoNaAgenda(Guid Id, string Titulo, Guid CampanhaId, string CampanhaNome, DateTimeOffset Inicio, int DuracaoMin)
{
    public DateTimeOffset Fim => Inicio.AddMinutes(DuracaoMin);
}
