using System.Collections.Frozen;
using System.Text.Json;

namespace RPGuild.Application.Comum;

/// <summary>
/// Os nomes do contrato da API em inglês (docs/glossario-api.md). As classes e propriedades C# continuam em português:
/// esta política troca o nome da propriedade pelo do contrato ao serializar e ao ler o JSON. Nome que não está aqui sai
/// em camelCase, como antes. Vale para o JSON da API (MVC e SignalR) e para o JSON que a API grava no banco e devolve
/// como está (dados das notificações e das atividades, resultados e teste das rolagens). Os nomes com dois sentidos
/// (<c>Dados</c>, <c>Para</c>, <c>Diario</c>, <c>PedidoId</c>) usam <c>[JsonPropertyName]</c> no próprio record.
/// </summary>
public sealed class GlossarioDoContrato : JsonNamingPolicy
{
    public static readonly GlossarioDoContrato Instancia = new();

    private static readonly FrozenDictionary<string, string> Nomes = new Dictionary<string, string>
    {
        // Comuns
        ["Nome"] = "name",
        ["Titulo"] = "title",
        ["Descricao"] = "description",
        ["CriadoEm"] = "createdAt",
        ["CriadaEm"] = "createdAt",
        ["AtualizadoEm"] = "updatedAt",
        ["Motivo"] = "reason",
        ["Tipo"] = "type",
        ["CampanhaId"] = "campaignId",
        ["CampanhaNome"] = "campaignName",
        ["Mestre"] = "gm",
        ["Jogadores"] = "players",
        ["Jogador"] = "player",
        ["Convidados"] = "invitees",
        ["Convidado"] = "invitee",
        ["Dono"] = "owner",
        ["Papel"] = "role",
        ["Inicio"] = "start",
        ["Fim"] = "end",
        ["DuracaoMin"] = "durationMin",
        ["Itens"] = "items",
        ["ProximoCursor"] = "nextCursor",
        ["Limite"] = "limit",
        ["Dados"] = "data",
        ["CapaUrl"] = "coverUrl",
        ["CapaPath"] = "coverPath",
        ["RetratoUrl"] = "portraitUrl",
        ["RetratoPath"] = "portraitPath",
        ["Sistema"] = "system",
        ["Mensagem"] = "message",
        ["Acao"] = "action",
        ["ConfirmacaoNome"] = "confirmName",
        ["ConfirmacaoFrase"] = "confirmPhrase",
        ["PodeEditar"] = "canEdit",
        ["PodeResponder"] = "canRespond",

        // Auth e Perfil
        ["Senha"] = "password",
        ["NovaSenha"] = "newPassword",
        ["NovoEmail"] = "newEmail",
        ["Atual"] = "currentPassword",
        ["Nova"] = "newPassword",
        ["EmailNovo"] = "newEmail",
        ["Disponivel"] = "available",
        ["TemSenha"] = "hasPassword",
        ["TemGoogle"] = "hasGoogle",
        ["PrecisaDeNick"] = "needsNick",
        ["TokenDeCadastro"] = "signupToken",

        ["Preferencias"] = "preferences",
        ["CorDoDado"] = "diceColor",
        ["CorDaBandeja"] = "trayColor",
        ["DadoPersonalizado"] = "customDice",
        ["DadosSalvos"] = "savedDice",
        ["EhAdministrador"] = "isAdmin",
        ["CostumaJogarComo"] = "playsAs",
        ["SistemasFavoritos"] = "favoriteSystems",

        // Tours
        ["Versao"] = "version",
        ["VistoEm"] = "seenAt",

        // Taberna
        ["EmailOuNick"] = "emailOrNick",
        ["Recebidos"] = "received",
        ["Enviados"] = "sent",
        ["De"] = "from",
        ["CampanhasEmComum"] = "campaignsInCommon",
        ["AmigosDesde"] = "friendsSince",
        ["NoRpguildDesde"] = "memberSince",
        ["Amizade"] = "friendship",

        // Notificações (inclusive as chaves de dados)
        ["NaoLidas"] = "unread",
        ["Lida"] = "isRead",
        ["DeUserId"] = "fromUserId",
        ["DeNome"] = "fromName",
        ["DeNick"] = "fromNick",
        ["ConviteId"] = "inviteId",
        ["MestreNome"] = "gmName",
        ["MestreNick"] = "gmNick",
        ["SessaoId"] = "sessionId",
        ["Resultado"] = "result",
        ["DocumentoId"] = "documentId",
        ["ConflitoComId"] = "conflictWithId",
        ["ConflitoComTitulo"] = "conflictWithTitle",
        ["ConflitoComCampanhaId"] = "conflictWithCampaignId",
        ["ConflitoComCampanhaNome"] = "conflictWithCampaignName",
        ["ConflitoComInicio"] = "conflictWithStart",
        ["ConflitoComDuracaoMin"] = "conflictWithDurationMin",

        // Conversas (chat privado)
        ["Texto"] = "text",
        ["Membros"] = "members",

        // Campanhas e convites (inclusive as chaves de dados das atividades)
        ["Ativo"] = "isActive",
        ["ProximaSessao"] = "nextSession",
        ["Estatisticas"] = "stats",
        ["SessoesJogadas"] = "sessionsPlayed",
        ["HorasDeMesa"] = "hoursPlayed",
        ["Documentos"] = "documents",
        ["OndeParamos"] = "lastSession",
        ["Resumo"] = "summary",
        ["AtividadeRecente"] = "recentActivity",
        ["Autor"] = "author",
        ["MeuPedidoDeSaida"] = "myLeaveRequest",
        ["Bandeja"] = "tray",
        ["OpcoesDeRegras"] = "ruleOptions",
        ["PermitirAtributosRolados"] = "allowRolledAbilities",
        ["PermitirPvRolado"] = "allowRolledHp",
        ["RegrasOpcionais"] = "optionalRules",
        ["PermitirRolagensEscondidas"] = "allowHiddenRolls",
        ["Epoca"] = "era",
        ["FaseDeDesenvolvimento"] = "developmentPhase",
        ["Aberta"] = "open",
        ["Contagem"] = "responseCounts",
        ["EntrouEm"] = "joinedAt",
        ["Ficha"] = "character",
        ["Presenca"] = "attendance",
        ["Foi"] = "attended",
        ["UltimaRolagem"] = "lastRoll",
        ["Campanha"] = "campaign",
        ["NaMesa"] = "members",
        ["ConvidadoPor"] = "invitedBy",
        ["Membro"] = "member",
        ["Convite"] = "invite",
        ["InicioAntigo"] = "previousStart",

        // Links de convite
        ["Codigo"] = "code",
        ["ExpiraEm"] = "expiresAt",
        ["Situacao"] = "status",
        ["Pessoa"] = "person",
        ["TotalDeJogadores"] = "playerCount",
        ["PeloLink"] = "viaLink",

        // Fichas
        ["Anotacoes"] = "notes",
        ["Npc"] = "isNpc",
        ["Pronta"] = "isReady",
        ["EscolhidaPor"] = "takenBy",

        // Mapa
        ["Ligado"] = "enabled",
        ["ImagemUrl"] = "imageUrl",
        ["ImagemPath"] = "imagePath",
        ["Alfinetes"] = "pins",
        ["FichaId"] = "characterId",
        ["FichaNome"] = "characterName",
        ["PodeMover"] = "canMove",

        // Clocks (Fabula Ultima)
        ["Secoes"] = "sections",
        ["Preenchidas"] = "filled",
        ["VisivelParaJogadores"] = "visibleToPlayers",
        ["Ordem"] = "position",

        // Sessões
        ["Passada"] = "isPast",
        ["SouMestre"] = "isGm",
        ["MinhaResposta"] = "myResponse",
        ["ConflitoCom"] = "conflictsWith",
        ["RespondidoEm"] = "respondedAt",
        ["Vou"] = "going",
        ["Talvez"] = "maybe",
        ["NaoVou"] = "notGoing",
        ["Pendente"] = "pending",

        // Saída de player
        ["PedidoPendente"] = "pendingLeaveRequest",
        ["Fichas"] = "characters",
        ["SessoesFuturas"] = "upcomingSessions",
        ["Docs"] = "documents",

        // Documentos
        ["Conteudo"] = "content",
        ["Visibilidade"] = "visibility",
        ["VisivelPara"] = "viewerIds",
        ["Compartilhado"] = "shared",
        ["Pasta"] = "folder",
        ["Caminho"] = "breadcrumb",
        ["Marcado"] = "marked",
        ["Destino"] = "destination",
        ["AntesDe"] = "before",
        ["Meus"] = "mine",
        ["Outros"] = "others",
        ["DonoId"] = "ownerId",
        ["ItemTipo"] = "itemType",

        // Rolagens e bandeja (inclusive o JSON gravado em resultados e teste)
        ["Origem"] = "source",
        ["FormulaFinal"] = "finalFormula",
        ["Modo"] = "mode",
        ["Teste"] = "check",
        ["Chave"] = "key",
        ["Rotulo"] = "label",
        ["Personagem"] = "character",
        ["Resultados"] = "results",
        ["Notacao"] = "notation",
        ["Lados"] = "sides",
        ["Valor"] = "value",
        ["Descartado"] = "dropped",
        ["Explodido"] = "exploded",
        ["Rerrolado"] = "rerolled",
        ["ValorAntes"] = "previousValue",
        ["Constante"] = "constant",
        ["Quantidade"] = "count",
        ["Livre"] = "free",
        ["Dia"] = "date",
        ["Rolagem"] = "roll",
        ["Pedido"] = "rollRequest",
        ["Chamados"] = "targets",
        ["Sucesso"] = "success",
        ["Cd"] = "dc",
        ["EncerradoEm"] = "closedAt",
        ["ReveladaEm"] = "revealedAt",
        ["Cego"] = "blind",
        ["AbertaPor"] = "openBy",
        ["Usuarios"] = "users",

        // Conteúdo D&D (catálogo). "origin" usa [JsonPropertyName]: "Origem" já é "source" nas rolagens.
        ["NomeOriginal"] = "originalName",
        ["Nivel"] = "level",
        ["Escola"] = "school",
        ["Raridade"] = "rarity",
        ["TipoDeCriatura"] = "creatureType",
        ["Categoria"] = "category",
        ["ClasseDona"] = "ownerClass",
        ["NaoEncontrados"] = "notFound",
    }.ToFrozenDictionary();

    public override string ConvertName(string name) => Nomes.TryGetValue(name, out var novo) ? novo : CamelCase.ConvertName(name);

    /// <summary>
    /// Um caminho de validação ("Teste.Tipo", "Convidados[0]") com cada segmento no nome do contrato.
    /// </summary>
    public static string Caminho(string caminho) =>
        string.Join('.', caminho.Split('.').Select(segmento =>
        {
            var indice = segmento.IndexOf('[', StringComparison.Ordinal);
            return indice < 0 ? Instancia.ConvertName(segmento) : Instancia.ConvertName(segmento[..indice]) + segmento[indice..];
        }));
}
