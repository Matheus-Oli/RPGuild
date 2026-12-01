using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Contrato da API em inglês: o JSON que a API grava e devolve como está passa para os nomes e valores em inglês.
    /// Notificações (tipo e chaves de dados), atividades (tipo e chaves de dados, inclusive o autor), rolagens (resultados
    /// e teste) e pedidos de teste (teste, com o tipo). O Down faz o caminho de volta.
    /// </summary>
    public partial class ContratoEmInglesJson : Migration
    {
        private static readonly (string Antigo, string Novo)[] TiposDeNotificacao =
        [
            ("boas_vindas", "welcome"), ("redefinicao_senha", "password_reset"), ("senha_alterada", "password_changed"),
            ("email_alterado", "email_changed"), ("confirmacao_email", "email_confirmation"),
            ("amizade_recebida", "friend_request_received"), ("amizade_aceita", "friend_request_accepted"),
            ("amizade_recusada", "friend_request_declined"), ("campanha_editada", "campaign_updated"),
            ("campanha_excluida", "campaign_deleted"), ("convite_recebido", "invite_received"), ("convite_aceito", "invite_accepted"),
            ("convite_recusado", "invite_declined"), ("convite_cancelado", "invite_canceled"), ("jogador_entrou", "player_joined"),
            ("saida_solicitada", "leave_requested"), ("saida_respondida", "leave_request_answered"),
            ("removido_da_campanha", "removed_from_campaign"), ("sessao_convite", "session_invite"), ("sessao_alterada", "session_updated"),
            ("sessao_cancelada", "session_canceled"), ("sessao_removido", "session_uninvited"), ("sessao_resposta", "session_response"),
            ("sessao_conflito", "session_conflict"), ("sessao_lembrete_24h", "session_reminder_24h"),
            ("sessao_lembrete_1h", "session_reminder_1h"), ("documento_publicado", "document_published"),
            ("documento_editado", "document_updated"),
        ];

        // As chaves de dados das notificações. O pedidoId depende do tipo (amizade ou saída) e é tratado à parte.
        private static readonly (string Antigo, string Novo)[] ChavesDeNotificacao =
        [
            ("deUserId", "fromUserId"), ("deNome", "fromName"), ("deNick", "fromNick"), ("nome", "name"), ("conviteId", "inviteId"),
            ("campanhaId", "campaignId"), ("campanhaNome", "campaignName"), ("mestreNome", "gmName"), ("mestreNick", "gmNick"),
            ("mensagem", "message"), ("resultado", "result"), ("motivo", "reason"), ("sessaoId", "sessionId"), ("titulo", "title"),
            ("inicio", "start"), ("duracaoMin", "durationMin"), ("documentoId", "documentId"), ("emailNovo", "newEmail"),
            ("conflitoComId", "conflictWithId"), ("conflitoComTitulo", "conflictWithTitle"),
            ("conflitoComCampanhaId", "conflictWithCampaignId"), ("conflitoComCampanhaNome", "conflictWithCampaignName"),
            ("conflitoComInicio", "conflictWithStart"), ("conflitoComDuracaoMin", "conflictWithDurationMin"),
        ];

        private static readonly (string Antigo, string Novo)[] TiposDeAtividade =
        [
            ("sessao_marcada", "session_scheduled"), ("sessao_remarcada", "session_rescheduled"),
            ("sessao_cancelada", "session_canceled"), ("documento_publicado", "document_published"),
        ];

        private static readonly (string Antigo, string Novo)[] ChavesDeAtividade =
        [
            ("sessaoId", "sessionId"), ("titulo", "title"), ("inicio", "start"), ("inicioAntigo", "previousStart"), ("documentoId", "documentId"),
        ];

        private static readonly (string Antigo, string Novo)[] TiposDeTeste =
        [
            ("pericia", "skill"), ("atributo", "ability"), ("salvaguarda", "saving_throw"), ("iniciativa", "initiative"),
        ];

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder) => Migrar(migrationBuilder, paraIngles: true);

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder) => Migrar(migrationBuilder, paraIngles: false);

        private static void Migrar(MigrationBuilder migrationBuilder, bool paraIngles)
        {
            Notificacoes(migrationBuilder, paraIngles);
            Atividades(migrationBuilder, paraIngles);
            Rolagens(migrationBuilder, paraIngles);
            PedidosDeTeste(migrationBuilder, paraIngles);
        }

        private static void Notificacoes(MigrationBuilder migrationBuilder, bool paraIngles)
        {
            var chaves = Sentido(ChavesDeNotificacao, paraIngles);
            var (pedido, amizade, saida) = paraIngles
                ? ("pedidoId", "'amizade_recebida'", "'saida_solicitada', 'saida_respondida'")
                : ("friendRequestId', 'leaveRequestId", "'friend_request_received'", "'leave_requested', 'leave_request_answered'");

            // As chaves, ainda com o tipo antigo (é ele que diz de que pedido é o pedidoId).
            var nomeDoPedido = paraIngles
                ? $"CASE WHEN tipo IN ({amizade}) THEN 'friendRequestId' WHEN tipo IN ({saida}) THEN 'leaveRequestId' ELSE e.key END"
                : "'pedidoId'";
            migrationBuilder.Sql($"""
                UPDATE notifications SET dados = (
                    SELECT jsonb_object_agg(
                        CASE WHEN e.key IN ('{pedido}') THEN {nomeDoPedido} ELSE COALESCE(m.novo, e.key) END,
                        e.value)
                    FROM jsonb_each(dados) e
                    LEFT JOIN (VALUES {Valores(chaves)}) m(antigo, novo) ON m.antigo = e.key)
                WHERE dados <> '{"{}"}'::jsonb;
                """);

            // Os valores dentro de dados: o resultado da saída (nº 15) e a resposta da sessão (nº 23).
            var (resultado, status) = paraIngles ? ("result", "status") : ("resultado", "status");
            var (tipoSaida, tipoResposta) = paraIngles ? ("saida_respondida", "sessao_resposta") : ("leave_request_answered", "session_response");
            migrationBuilder.Sql(
                $"UPDATE notifications SET dados = jsonb_set(dados, '{{{resultado}}}', to_jsonb({Caso($"dados->>'{resultado}'", Sentido([("aprovada", "approved"), ("recusada", "declined")], paraIngles))})) " +
                $"WHERE tipo = '{tipoSaida}' AND dados ? '{resultado}';");
            migrationBuilder.Sql(
                $"UPDATE notifications SET dados = jsonb_set(dados, '{{{status}}}', to_jsonb({Caso($"dados->>'{status}'", Sentido([("pendente", "pending"), ("vou", "going"), ("nao_vou", "not_going"), ("talvez", "maybe")], paraIngles))})) " +
                $"WHERE tipo = '{tipoResposta}' AND dados ? '{status}';");

            TrocarTexto(migrationBuilder, "notifications", "tipo", Sentido(TiposDeNotificacao, paraIngles));
        }

        private static void Atividades(MigrationBuilder migrationBuilder, bool paraIngles)
        {
            var (autor, autorNovo, nome, nomeNovo) = paraIngles ? ("autor", "author", "nome", "name") : ("author", "autor", "name", "nome");
            migrationBuilder.Sql($"""
                UPDATE campaign_activities SET dados = (
                    SELECT jsonb_object_agg(
                        CASE WHEN e.key = '{autor}' THEN '{autorNovo}' ELSE COALESCE(m.novo, e.key) END,
                        CASE WHEN e.key = '{autor}' THEN jsonb_build_object('{nomeNovo}', e.value->'{nome}', 'nick', e.value->'nick') ELSE e.value END)
                    FROM jsonb_each(dados) e
                    LEFT JOIN (VALUES {Valores(Sentido(ChavesDeAtividade, paraIngles))}) m(antigo, novo) ON m.antigo = e.key)
                WHERE dados <> '{"{}"}'::jsonb;
                """);

            TrocarTexto(migrationBuilder, "campaign_activities", "tipo", Sentido(TiposDeAtividade, paraIngles));
        }

        private static void Rolagens(MigrationBuilder migrationBuilder, bool paraIngles)
        {
            // teste: {tipo, chave} <-> {type, key}
            var (tipo, chave, tipoNovo, chaveNovo) = paraIngles ? ("tipo", "chave", "type", "key") : ("type", "key", "tipo", "chave");
            migrationBuilder.Sql(
                $"UPDATE dice_rolls SET teste = jsonb_build_object('{tipoNovo}', teste->'{tipo}', '{chaveNovo}', teste->'{chave}') WHERE teste IS NOT NULL;");

            // resultados: [{notacao, lados, dados: [{valor, descartado, explodido, rerrolado, valorAntes?}], subtotal} | {constante}]
            string[] de = ["constante", "notacao", "lados", "dados", "subtotal", "valor", "descartado", "explodido", "rerrolado", "valorAntes"];
            string[] para = ["constant", "notation", "sides", "dice", "subtotal", "value", "dropped", "exploded", "rerolled", "previousValue"];
            var (a, n) = paraIngles ? (de, para) : (para, de);
            migrationBuilder.Sql($"""
                UPDATE dice_rolls SET resultados = (
                    SELECT COALESCE(jsonb_agg(
                        CASE WHEN t ? '{a[0]}' THEN jsonb_build_object('{n[0]}', t->'{a[0]}')
                        ELSE jsonb_build_object(
                            '{n[1]}', t->'{a[1]}',
                            '{n[2]}', t->'{a[2]}',
                            '{n[3]}', (
                                SELECT COALESCE(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                                    '{n[5]}', d->'{a[5]}', '{n[6]}', d->'{a[6]}', '{n[7]}', d->'{a[7]}', '{n[8]}', d->'{a[8]}', '{n[9]}', d->'{a[9]}'))
                                    ORDER BY i), '[]'::jsonb)
                                FROM jsonb_array_elements(t->'{a[3]}') WITH ORDINALITY x(d, i)),
                            '{n[4]}', t->'{a[4]}')
                        END ORDER BY ordem), '[]'::jsonb)
                    FROM jsonb_array_elements(resultados) WITH ORDINALITY y(t, ordem));
                """);
        }

        private static void PedidosDeTeste(MigrationBuilder migrationBuilder, bool paraIngles)
        {
            // teste: {tipo, chave, rotulo} <-> {type, key, label}, com o valor do tipo também.
            var (tipo, chave, rotulo, tipoNovo, chaveNovo, rotuloNovo) = paraIngles
                ? ("tipo", "chave", "rotulo", "type", "key", "label")
                : ("type", "key", "label", "tipo", "chave", "rotulo");
            migrationBuilder.Sql(
                $"UPDATE roll_requests SET teste = jsonb_build_object(" +
                $"'{tipoNovo}', to_jsonb({Caso($"teste->>'{tipo}'", Sentido(TiposDeTeste, paraIngles))}), " +
                $"'{chaveNovo}', teste->'{chave}', '{rotuloNovo}', teste->'{rotulo}');");
        }

        private static (string Antigo, string Novo)[] Sentido((string Antigo, string Novo)[] pares, bool paraIngles) =>
            paraIngles ? pares : [.. pares.Select(p => (p.Novo, p.Antigo))];

        private static string Valores((string Antigo, string Novo)[] pares) =>
            string.Join(", ", pares.Select(p => $"('{p.Antigo}', '{p.Novo}')"));

        // CASE de texto: o que não está na lista fica como está.
        private static string Caso(string expressao, (string Antigo, string Novo)[] pares) =>
            $"CASE {expressao} {string.Join(" ", pares.Select(p => $"WHEN '{p.Antigo}' THEN '{p.Novo}'"))} ELSE {expressao} END";

        private static void TrocarTexto(MigrationBuilder migrationBuilder, string tabela, string coluna, (string Antigo, string Novo)[] pares) =>
            migrationBuilder.Sql(
                $"UPDATE {tabela} SET {coluna} = {Caso(coluna, pares)} WHERE {coluna} IN ({string.Join(", ", pares.Select(p => $"'{p.Antigo}'"))});");
    }
}
