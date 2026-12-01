using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddRolagens : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "dice_rolls",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    campaign_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    character_id = table.Column<Guid>(type: "uuid", nullable: true),
                    personagem_nome = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    origem = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    descricao = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    formula = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    formula_final = table.Column<string>(type: "character varying(110)", maxLength: 110, nullable: false),
                    modo = table.Column<string>(type: "character varying(12)", maxLength: 12, nullable: false),
                    visibilidade = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    teste = table.Column<string>(type: "jsonb", nullable: true),
                    pedido_id = table.Column<Guid>(type: "uuid", nullable: true),
                    resultados = table.Column<string>(type: "jsonb", nullable: false),
                    total = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_dice_rolls", x => x.id);
                    table.ForeignKey(
                        name: "fk_dice_rolls_campaigns_campaign_id",
                        column: x => x.campaign_id,
                        principalTable: "campaigns",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_dice_rolls_characters_character_id",
                        column: x => x.character_id,
                        principalTable: "characters",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_dice_rolls_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_dice_rolls_campaign_id_created_at",
                table: "dice_rolls",
                columns: new[] { "campaign_id", "created_at" },
                descending: new[] { false, true });

            migrationBuilder.CreateIndex(
                name: "ix_dice_rolls_character_id_created_at",
                table: "dice_rolls",
                columns: new[] { "character_id", "created_at" },
                descending: new[] { false, true });

            migrationBuilder.CreateIndex(
                name: "ix_dice_rolls_created_at",
                table: "dice_rolls",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "ix_dice_rolls_user_id",
                table: "dice_rolls",
                column: "user_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "dice_rolls");
        }
    }
}
