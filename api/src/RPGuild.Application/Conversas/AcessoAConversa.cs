using RPGuild.Application.Comum;
using RPGuild.Domain.Conversas;

namespace RPGuild.Application.Conversas;

/// <param name="Eu">A participação de quem pediu.</param>
public sealed record ConversaAberta(Conversa Conversa, IReadOnlyList<ParticipanteDaConversa> Membros, ParticipanteDaConversa Eu)
{
    public IReadOnlyCollection<Guid> Ids => [.. Membros.Select(m => m.UserId)];
}

/// <summary>
/// Quem entra numa conversa e quem pode escrever nela.
/// </summary>
public sealed class AcessoAConversa(IConversaRepository conversas)
{
    /// <summary>
    /// Para quem não participa, a conversa "não existe" (404).
    /// </summary>
    public async Task<Resultado<ConversaAberta>> AbrirAsync(Guid userId, Guid conversaId, CancellationToken cancellationToken)
    {
        if (await conversas.BuscarAsync(conversaId, userId, cancellationToken) is not { } conversa)
        {
            return ErrosDeConversas.ConversaNaoEncontrada;
        }

        var membros = await conversas.ParticipantesAsync(conversaId, cancellationToken);
        return membros.FirstOrDefault(m => m.UserId == userId) is { } eu
            ? new ConversaAberta(conversa, membros, eu)
            : ErrosDeConversas.ConversaNaoEncontrada;
    }

    /// <summary>
    /// Como <see cref="AbrirAsync"/>, e com erro (403) se a pessoa só pode ler: a amizade acabou ou o mestre desligou o chat.
    /// </summary>
    public async Task<Resultado<ConversaAberta>> AbrirParaEscreverAsync(Guid userId, Guid conversaId, CancellationToken cancellationToken)
    {
        var aberta = await AbrirAsync(userId, conversaId, cancellationToken);
        return aberta.Valor is not { } a || await PodeEscreverAsync(a, cancellationToken)
            ? aberta
            : a.Conversa.CampanhaId is null ? ErrosDeConversas.NaoSaoAmigos : ErrosDeConversas.ChatDesligado;
    }

    private async Task<bool> PodeEscreverAsync(ConversaAberta aberta, CancellationToken cancellationToken)
    {
        var (conversa, membros, eu) = aberta;
        if (conversa.CampanhaId is { } campanhaId)
        {
            return await conversas.ChatLigadoAsync(campanhaId, cancellationToken);
        }

        return conversa.EhGrupo
            || (membros.FirstOrDefault(m => m.UserId != eu.UserId) is { } outro
                && (await conversas.AmigosEntreAsync(eu.UserId, [outro.UserId], cancellationToken)).Count > 0);
    }
}
