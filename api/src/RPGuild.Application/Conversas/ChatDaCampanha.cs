namespace RPGuild.Application.Conversas;

/// <summary>
/// Avisa quem participa do chat da campanha de que ele mudou (nome, membros, ligado ou desligado). Os participantes são
/// gravados junto com os membros da campanha, nos repositórios dela.
/// </summary>
public sealed class ChatDaCampanha(
    IConversaRepository conversas, EventosDasConversas eventos, AvisosDeMensagem avisos, FotosDasConversas fotos)
{
    /// <param name="saiu">Quem acabou de sair da campanha: o chat some para ele.</param>
    public async Task AvisarMudancaAsync(Guid campanhaId, CancellationToken cancellationToken, Guid? saiu = null)
    {
        if (await conversas.BuscarDaCampanhaAsync(campanhaId, cancellationToken) is not { } chat)
        {
            return;
        }

        var membros = await conversas.ParticipantesAsync(chat.Id, cancellationToken);
        List<Guid> ids = [.. membros.Select(m => m.UserId)];
        await eventos.MudouAsync(ids, chat.Id, EventosDasConversas.Atualizada, cancellationToken);
        if (!await conversas.ChatLigadoAsync(campanhaId, cancellationToken))
        {
            await avisos.LimparAsync(ids, chat.Id, cancellationToken);
        }

        if (saiu is { } userId)
        {
            await eventos.MudouAsync([userId], chat.Id, EventosDasConversas.Excluida, cancellationToken);
            await avisos.LimparAsync([userId], chat.Id, cancellationToken);
        }
    }

    /// <summary>
    /// A campanha foi cancelada: o chat some da tela de todos, mas continua guardado (o cancelamento pode ser desfeito).
    /// </summary>
    public async Task SumirAsync(Guid campanhaId, CancellationToken cancellationToken)
    {
        if (await conversas.BuscarDaCampanhaAsync(campanhaId, cancellationToken) is { } chat)
        {
            List<Guid> ids = [.. (await conversas.ParticipantesAsync(chat.Id, cancellationToken)).Select(m => m.UserId)];
            await eventos.MudouAsync(ids, chat.Id, EventosDasConversas.Excluida, cancellationToken);
            await avisos.LimparAsync(ids, chat.Id, cancellationToken);
        }
    }

    /// <summary>
    /// Antes de excluir a campanha: o chat vai embora com ela. Devolve o que fazer depois de confirmar: o aviso e a exclusão
    /// das fotos.
    /// </summary>
    public async Task<Func<CancellationToken, Task>> PrepararExclusaoAsync(Guid campanhaId, CancellationToken cancellationToken)
    {
        if (await conversas.BuscarDaCampanhaAsync(campanhaId, cancellationToken) is not { } chat)
        {
            return _ => Task.CompletedTask;
        }

        var ids = (await conversas.ParticipantesAsync(chat.Id, cancellationToken)).Select(m => m.UserId).ToList();
        var fotosDoChat = await conversas.FotosDaConversaAsync(chat.Id, cancellationToken);
        return async ct =>
        {
            await eventos.MudouAsync(ids, chat.Id, EventosDasConversas.Excluida, ct);
            await avisos.LimparAsync(ids, chat.Id, ct);
            await fotos.ApagarSemUsoAsync(fotosDoChat);
        };
    }
}
