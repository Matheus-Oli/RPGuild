using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Contrato da API em inglês: os valores das colunas de texto passam do português para o inglês (os nomes de tabelas
    /// e colunas não mudam), e os três índices únicos parciais que filtram pelo status são recriados com o valor novo.
    /// </summary>
    public partial class ContratoEmInglesValores : Migration
    {
        // (tabela, coluna, [(antigo, novo)]). O Down faz o caminho de volta.
        private static readonly (string Tabela, string Coluna, (string Antigo, string Novo)[] Valores)[] Colunas =
        [
            ("campaigns", "modo_bandeja", [("livre", "free"), ("so_quando_pedido", "only_on_request"), ("pausada", "paused")]),
            ("dice_rolls", "origem", [("ficha", "character"), ("bandeja", "tray")]),
            ("dice_rolls", "modo", [("vantagem", "advantage"), ("desvantagem", "disadvantage")]),
            ("dice_rolls", "visibilidade", [("publica", "public"), ("oculta_mestre", "gm_hidden")]),
            ("roll_requests", "status", [("aberto", "open"), ("encerrado", "closed")]),
            ("documents", "visibilidade", [("privada", "private"), ("publica", "public")]),
            ("session_invites", "status", [("pendente", "pending"), ("vou", "going"), ("nao_vou", "not_going"), ("talvez", "maybe")]),
            ("game_sessions", "status", [("agendada", "scheduled"), ("cancelada", "canceled")]),
            ("campaign_invites", "status", [("pendente", "pending"), ("aceito", "accepted"), ("recusado", "declined"), ("cancelado", "canceled")]),
            ("campaign_leave_requests", "status", [("pendente", "pending"), ("aprovada", "approved"), ("recusada", "declined"), ("cancelada", "canceled")]),
            ("friendships", "status", [("pendente", "pending"), ("aceita", "accepted"), ("recusada", "declined")]),
            ("user_tours", "tour", [("ficha", "character"), ("campanha_mestre", "campaign_gm"), ("campanha_jogador", "campaign_player"), ("agenda", "schedule")]),
        ];

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_roll_requests_aberto",
                table: "roll_requests");

            migrationBuilder.DropIndex(
                name: "ix_campaign_leave_requests_pendente",
                table: "campaign_leave_requests");

            migrationBuilder.DropIndex(
                name: "ix_campaign_invites_pendente",
                table: "campaign_invites");

            migrationBuilder.AlterColumn<string>(
                name: "modo_bandeja",
                table: "campaigns",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "free",
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20,
                oldDefaultValue: "livre");

            // Com os índices parciais fora, os valores trocam sem bater no filtro antigo.
            TrocarValores(migrationBuilder, paraIngles: true);

            migrationBuilder.CreateIndex(
                name: "ix_roll_requests_aberto",
                table: "roll_requests",
                column: "campaign_id",
                unique: true,
                filter: "status = 'open'");

            migrationBuilder.CreateIndex(
                name: "ix_campaign_leave_requests_pendente",
                table: "campaign_leave_requests",
                columns: new[] { "campaign_id", "user_id" },
                unique: true,
                filter: "status = 'pending'");

            migrationBuilder.CreateIndex(
                name: "ix_campaign_invites_pendente",
                table: "campaign_invites",
                columns: new[] { "campaign_id", "user_id" },
                unique: true,
                filter: "status = 'pending'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_roll_requests_aberto",
                table: "roll_requests");

            migrationBuilder.DropIndex(
                name: "ix_campaign_leave_requests_pendente",
                table: "campaign_leave_requests");

            migrationBuilder.DropIndex(
                name: "ix_campaign_invites_pendente",
                table: "campaign_invites");

            migrationBuilder.AlterColumn<string>(
                name: "modo_bandeja",
                table: "campaigns",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "livre",
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20,
                oldDefaultValue: "free");

            TrocarValores(migrationBuilder, paraIngles: false);

            migrationBuilder.CreateIndex(
                name: "ix_roll_requests_aberto",
                table: "roll_requests",
                column: "campaign_id",
                unique: true,
                filter: "status = 'aberto'");

            migrationBuilder.CreateIndex(
                name: "ix_campaign_leave_requests_pendente",
                table: "campaign_leave_requests",
                columns: new[] { "campaign_id", "user_id" },
                unique: true,
                filter: "status = 'pendente'");

            migrationBuilder.CreateIndex(
                name: "ix_campaign_invites_pendente",
                table: "campaign_invites",
                columns: new[] { "campaign_id", "user_id" },
                unique: true,
                filter: "status = 'pendente'");
        }

        private static void TrocarValores(MigrationBuilder migrationBuilder, bool paraIngles)
        {
            foreach (var (tabela, coluna, valores) in Colunas)
            {
                var pares = valores.Select(v => paraIngles ? (De: v.Antigo, Para: v.Novo) : (De: v.Novo, Para: v.Antigo)).ToList();
                var casos = string.Join(" ", pares.Select(v => $"WHEN '{v.De}' THEN '{v.Para}'"));
                var lista = string.Join(", ", pares.Select(v => $"'{v.De}'"));
                migrationBuilder.Sql($"UPDATE {tabela} SET {coluna} = CASE {coluna} {casos} END WHERE {coluna} IN ({lista});");
            }
        }
    }
}
