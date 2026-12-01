using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using RPGuild.Api.Http;
using RPGuild.Application.Campanhas;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Campanha em tempo real (/hubs/campaign). O front entra no grupo ao abrir a campanha e sai ao fechar; o mestre
/// também entra no grupo só dele. As conexões ficam anotadas em <see cref="ConexoesNaCampanha"/>, para a remoção do
/// jogador conseguir tirá-las dos grupos.
/// </summary>
[Authorize]
public sealed class CampaignHub(AcessoACampanha acessos, ConexoesNaCampanha conexoes) : Hub
{
    public const string Rota = "/hubs/campaign";

    /// <summary>
    /// Nomes dos eventos que o front escuta (os mesmos do documento do projeto).
    /// </summary>
    public static class Eventos
    {
        public const string MemberChanged = nameof(MemberChanged);
        public const string CampaignUpdated = nameof(CampaignUpdated);
        public const string CampaignDeleted = nameof(CampaignDeleted);
        public const string InvitesChanged = nameof(InvitesChanged);
        public const string CharacterUpdated = nameof(CharacterUpdated);
        public const string CharacterDeleted = nameof(CharacterDeleted);
        public const string SessionChanged = nameof(SessionChanged);
        public const string LeaveRequestChanged = nameof(LeaveRequestChanged);
        public const string DocumentChanged = nameof(DocumentChanged);
        public const string RollCreated = nameof(RollCreated);
    }

    /// <summary>
    /// Só o mestre ou um jogador, conferido a cada chamada. Para os outros (ou campanha inexistente), a mesma mensagem
    /// genérica, que não revela se a campanha existe.
    /// </summary>
    public async Task JoinCampaign(Guid campanhaId)
    {
        var userId = Context.User!.Id();
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, Context.ConnectionAborted);
        if (!acesso.Sucesso)
        {
            throw new HubException(ErrosDeCampanha.CampanhaNaoEncontrada.Titulo);
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, GruposDaCampanha.Todos(campanhaId), Context.ConnectionAborted);
        if (acesso.Valor!.OwnerId == userId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, GruposDaCampanha.Mestre(campanhaId), Context.ConnectionAborted);
        }

        conexoes.Entrou(campanhaId, userId, Context.ConnectionId);

        // Corrida com a remoção do jogador: se ela tirou as conexões dele dos grupos entre a primeira conferência e a
        // entrada nos grupos, esta conexão ficaria lá. Conferido de novo depois de entrar, ela sai se ele não é mais membro.
        if (!(await acessos.DeMembroAsync(userId, campanhaId, Context.ConnectionAborted)).Sucesso)
        {
            await LeaveCampaign(campanhaId);
            throw new HubException(ErrosDeCampanha.CampanhaNaoEncontrada.Titulo);
        }
    }

    /// <summary>
    /// Sai dos dois grupos. Sem erro se a conexão não estava neles.
    /// </summary>
    public async Task LeaveCampaign(Guid campanhaId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, GruposDaCampanha.Todos(campanhaId), Context.ConnectionAborted);
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, GruposDaCampanha.Mestre(campanhaId), Context.ConnectionAborted);
        conexoes.Saiu(campanhaId, Context.User!.Id(), Context.ConnectionId);
    }

    /// <summary>
    /// O SignalR já tira a conexão dos grupos; aqui ela sai também das anotações.
    /// </summary>
    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        conexoes.Desconectou(Context.ConnectionId);
        await base.OnDisconnectedAsync(exception);
    }
}
