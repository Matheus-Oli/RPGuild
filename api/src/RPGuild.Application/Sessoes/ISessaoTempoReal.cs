namespace RPGuild.Application.Sessoes;

/// <summary>
/// Porta para empurrar os eventos de sessão ao grupo da campanha no hub de campanha (SignalR, na Api).
/// Use pelo <see cref="EventosDaSessao"/>, que só chama depois de gravar e não deixa uma falha quebrar a requisição.
/// </summary>
public interface ISessaoTempoReal
{
    /// <summary>
    /// Para o grupo da campanha (mestre e jogadores com ela aberta).
    /// </summary>
    Task SessaoMudouAsync(SessaoMudouEvento evento, CancellationToken cancellationToken);
}

/// <summary>
/// Só os ids e o que aconteceu: o front busca a sessão de novo, já calculada para quem está vendo.
/// </summary>
/// <param name="Tipo">Um dos <see cref="TiposDeMudancaDeSessao"/>.</param>
public sealed record SessaoMudouEvento(Guid SessionId, Guid CampaignId, string Tipo);

public static class TiposDeMudancaDeSessao
{
    public const string Criada = "criada";
    public const string Alterada = "alterada";
    public const string Convidados = "convidados";
    public const string Cancelada = "cancelada";
    public const string Resposta = "resposta";
}
