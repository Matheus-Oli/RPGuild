using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class EstatisticasDeRolagem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "roll_stats",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    system_id = table.Column<int>(type: "integer", nullable: false),
                    total = table.Column<int>(type: "integer", nullable: false),
                    criticos = table.Column<int>(type: "integer", nullable: false),
                    falhas_criticas = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_roll_stats", x => new { x.user_id, x.system_id });
                    table.ForeignKey(
                        name: "fk_roll_stats_game_systems_system_id",
                        column: x => x.system_id,
                        principalTable: "game_systems",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_roll_stats_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_roll_stats_system_id",
                table: "roll_stats",
                column: "system_id");

            // Começa pelas rolagens que a limpeza de 7 dias ainda não apagou, com as regras de CriticoDaRolagem: só as que a
            // mesa viu. Sistema 4 = Call of Cthulhu, 6 = Fabula Ultima; nos outros, o 20 e o 1 naturais.
            migrationBuilder.Sql(
                """
                INSERT INTO roll_stats (user_id, system_id, total, criticos, falhas_criticas)
                SELECT r.user_id, c.system_id, count(*),
                    count(*) FILTER (WHERE k.sucesso),
                    count(*) FILTER (WHERE k.falha AND NOT k.sucesso)
                FROM dice_rolls r
                JOIN campaigns c ON c.id = r.campaign_id
                CROSS JOIN LATERAL (
                    SELECT
                        CASE c.system_id
                            WHEN 4 THEN COALESCE(r.teste ->> 'level' = 'critical', false)
                            WHEN 6 THEN COALESCE(r.teste ->> 'critical' = 'true', false)
                            ELSE r.resultados @? '$[*] ? (@.sides == 20).dice[*] ? (@.value == 20 && @.dropped == false)'
                        END AS sucesso,
                        CASE c.system_id
                            WHEN 4 THEN COALESCE(r.teste ->> 'level' = 'fumble', false)
                            WHEN 6 THEN COALESCE(r.teste ->> 'fumble' = 'true', false)
                            ELSE r.resultados @? '$[*] ? (@.sides == 20).dice[*] ? (@.value == 1 && @.dropped == false)'
                        END AS falha
                ) k
                WHERE r.visibilidade = 'public' OR r.revelada_em IS NOT NULL
                GROUP BY r.user_id, c.system_id;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "roll_stats");
        }
    }
}
