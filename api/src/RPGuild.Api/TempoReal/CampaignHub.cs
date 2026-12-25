using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using RPGuild.Api.Http;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Musicas;
using RPGuild.Application.Rolagens;

namespace RPGuild.Api.TempoReal;

/// <summary>
/// Campanha em tempo real (/hubs/campaign). O front entra no grupo ao abrir a campanha e sai ao fechar; o mestre
/// também entra no grupo só dele. A bandeja abre e fecha à parte (OpenTray e CloseTray), com o grupo dela. As conexões
/// ficam anotadas em <see cref="ConexoesNaCampanha"/>, para a remoção do jogador conseguir tirá-las dos grupos e para
/// saber quem está com a bandeja aberta.
/// </summary>
[Authorize]
public sealed class CampaignHub(
    AcessoACampanha acessos,
    ConexoesNaCampanha conexoes,
    PresencaNosMapasMentais nosMapasMentais,
    EventosDaBandeja eventosDaBandeja,
    MusicaService musicas) : Hub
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
        public const string RuleOptionsChanged = nameof(RuleOptionsChanged);
        public const string InvitesChanged = nameof(InvitesChanged);
        public const string CharacterUpdated = nameof(CharacterUpdated);
        public const string CharacterDeleted = nameof(CharacterDeleted);
        public const string ReadyCharactersChanged = nameof(ReadyCharactersChanged);
        public const string SessionChanged = nameof(SessionChanged);
        public const string LeaveRequestChanged = nameof(LeaveRequestChanged);
        public const string DocumentChanged = nameof(DocumentChanged);
        public const string RollCreated = nameof(RollCreated);
        public const string RollRevealed = nameof(RollRevealed);
        public const string RollUpdated = nameof(RollUpdated);
        public const string TrayPresenceChanged = nameof(TrayPresenceChanged);
        public const string TrayModeChanged = nameof(TrayModeChanged);
        public const string RollRequestChanged = nameof(RollRequestChanged);
        public const string TrayTargetsChanged = nameof(TrayTargetsChanged);
        public const string ClockChanged = nameof(ClockChanged);
        public const string MaterialsChanged = nameof(MaterialsChanged);
        public const string CraftingRequestChanged = nameof(CraftingRequestChanged);
        public const string TechnospheresChanged = nameof(TechnospheresChanged);
        public const string VehiclesChanged = nameof(VehiclesChanged);
        public const string CampaignItemsChanged = nameof(CampaignItemsChanged);
        public const string HomebrewChanged = nameof(HomebrewChanged);
        public const string MusicChanged = nameof(MusicChanged);
        public const string MindMapChanged = nameof(MindMapChanged);
        public const string MindMapCursorMoved = nameof(MindMapCursorMoved);
        public const string MindMapPresenceChanged = nameof(MindMapPresenceChanged);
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

        // Antes de contar esta conexão: com a mesa vazia há um tempo, a música que ficou tocando é pausada.
        await musicas.PausarSeVaziaAsync(campanhaId, Context.ConnectionAborted);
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
    /// Abre a bandeja nesta conexão: ela passa a receber as rolagens dos outros. Só o mestre ou um jogador, com a mesma
    /// checagem do JoinCampaign. Se o usuário não estava com a bandeja aberta em nenhuma conexão, sai o
    /// TrayPresenceChanged.
    /// </summary>
    public async Task OpenTray(Guid campanhaId)
    {
        var userId = Context.User!.Id();
        if (!(await acessos.DeMembroAsync(userId, campanhaId, Context.ConnectionAborted)).Sucesso)
        {
            throw new HubException(ErrosDeCampanha.CampanhaNaoEncontrada.Titulo);
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, GruposDaCampanha.Bandeja(campanhaId), Context.ConnectionAborted);
        var mudou = conexoes.AbriuBandeja(campanhaId, userId, Context.ConnectionId);

        // A mesma corrida com a remoção do jogador do JoinCampaign.
        if (!(await acessos.DeMembroAsync(userId, campanhaId, Context.ConnectionAborted)).Sucesso)
        {
            await CloseTray(campanhaId);
            throw new HubException(ErrosDeCampanha.CampanhaNaoEncontrada.Titulo);
        }

        if (mudou)
        {
            await eventosDaBandeja.PresencaMudouAsync(campanhaId, Context.ConnectionAborted);
        }
    }

    /// <summary>
    /// Fecha a bandeja nesta conexão. Sem erro se ela não estava aberta. Se era a última conexão do usuário com a bandeja
    /// aberta, sai o TrayPresenceChanged.
    /// </summary>
    public async Task CloseTray(Guid campanhaId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, GruposDaCampanha.Bandeja(campanhaId), Context.ConnectionAborted);
        if (conexoes.FechouBandeja(campanhaId, Context.User!.Id(), Context.ConnectionId))
        {
            await eventosDaBandeja.PresencaMudouAsync(campanhaId, Context.ConnectionAborted);
        }
    }

    /// <summary>
    /// Esta conexão abriu um mapa mental: sai o MindMapPresenceChanged com quem está nele. Como no ponteiro, confere só
    /// se a conexão entrou na campanha (JoinCampaign). O evento sai mesmo se a pessoa já estava em outra aba, porque é
    /// por ele que a aba nova recebe a lista.
    /// </summary>
    public async Task OpenMindMap(Guid campanhaId, Guid mapaId)
    {
        var userId = Context.User!.Id();
        if (!conexoes.Esta(campanhaId, userId, Context.ConnectionId))
        {
            return;
        }

        var mapa = new MapaAberto(campanhaId, mapaId);
        var antes = nosMapasMentais.Fechou(Context.ConnectionId);
        nosMapasMentais.Abriu(mapa, userId, Context.ConnectionId);
        if (antes is not null && antes != mapa)
        {
            await PresencaNoMapaMudouAsync(antes);
        }

        await PresencaNoMapaMudouAsync(mapa);
    }

    /// <summary>
    /// Esta conexão fechou o mapa mental que estava com aberto. Sem erro se não era nenhum.
    /// </summary>
    public async Task CloseMindMap()
    {
        if (nosMapasMentais.Fechou(Context.ConnectionId) is { } mapa)
        {
            await PresencaNoMapaMudouAsync(mapa);
        }
    }

    private Task PresencaNoMapaMudouAsync(MapaAberto mapa) =>
        Clients.Group(GruposDaCampanha.Todos(mapa.CampanhaId)).SendAsync(
            Eventos.MindMapPresenceChanged, PresencaNoMapaMental.De(mapa, nosMapasMentais), CancellationToken.None);

    /// <summary>
    /// O ponteiro de quem está com um mapa mental aberto, para os outros verem ao vivo. Nada é gravado, e o front manda
    /// poucas vezes por segundo: em vez de ir ao banco, confere só se esta conexão entrou na campanha (JoinCampaign).
    /// </summary>
    /// <param name="x">Null (com y) quando o ponteiro saiu do mapa.</param>
    public Task MoveMindMapCursor(Guid campanhaId, Guid mapaId, double? x, double? y)
    {
        var userId = Context.User!.Id();
        if (!conexoes.Esta(campanhaId, userId, Context.ConnectionId))
        {
            return Task.CompletedTask;
        }

        return Clients.OthersInGroup(GruposDaCampanha.Todos(campanhaId)).SendAsync(
            Eventos.MindMapCursorMoved, new PonteiroNoMapaMental(campanhaId, mapaId, userId, x, y), Context.ConnectionAborted);
    }

    /// <summary>
    /// O SignalR já tira a conexão dos grupos; aqui ela sai também das anotações, e as bandejas que ela deixou vazias para
    /// o usuário mandam o TrayPresenceChanged. O mapa mental que ela estava com aberto manda o MindMapPresenceChanged.
    /// </summary>
    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        foreach (var campanhaId in conexoes.Desconectou(Context.ConnectionId))
        {
            await eventosDaBandeja.PresencaMudouAsync(campanhaId, CancellationToken.None);
        }

        await CloseMindMap();
        await base.OnDisconnectedAsync(exception);
    }
}

public sealed record PonteiroNoMapaMental(
    [property: JsonPropertyName("campaignId")] Guid CampanhaId,
    [property: JsonPropertyName("mindMapId")] Guid MapaId,
    [property: JsonPropertyName("userId")] Guid UserId,
    [property: JsonPropertyName("x")] double? X,
    [property: JsonPropertyName("y")] double? Y);

/// <param name="UserIds">Quem está com o mapa aberto agora, cada pessoa uma vez.</param>
public sealed record PresencaNoMapaMental(
    [property: JsonPropertyName("campaignId")] Guid CampanhaId,
    [property: JsonPropertyName("mindMapId")] Guid MapaId,
    [property: JsonPropertyName("userIds")] IReadOnlyList<Guid> UserIds)
{
    public static PresencaNoMapaMental De(MapaAberto mapa, PresencaNosMapasMentais presenca) =>
        new(mapa.CampanhaId, mapa.MapaId, presenca.Usuarios(mapa));
}
