using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddBandeja : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "modo_bandeja",
                table: "campaigns",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "livre");

            migrationBuilder.CreateTable(
                name: "roll_requests",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    campaign_id = table.Column<Guid>(type: "uuid", nullable: false),
                    criado_por = table.Column<Guid>(type: "uuid", nullable: false),
                    teste = table.Column<string>(type: "jsonb", nullable: false),
                    cd = table.Column<int>(type: "integer", nullable: true),
                    status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    encerrado_em = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_roll_requests", x => x.id);
                    table.ForeignKey(
                        name: "fk_roll_requests_campaigns_campaign_id",
                        column: x => x.campaign_id,
                        principalTable: "campaigns",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_roll_requests_users_criado_por",
                        column: x => x.criado_por,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "roll_request_targets",
                columns: table => new
                {
                    request_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    roll_id = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_roll_request_targets", x => new { x.request_id, x.user_id });
                    table.ForeignKey(
                        name: "fk_roll_request_targets_dice_rolls_roll_id",
                        column: x => x.roll_id,
                        principalTable: "dice_rolls",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_roll_request_targets_roll_requests_request_id",
                        column: x => x.request_id,
                        principalTable: "roll_requests",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_roll_request_targets_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_dice_rolls_pedido_id",
                table: "dice_rolls",
                column: "pedido_id");

            migrationBuilder.CreateIndex(
                name: "ix_roll_request_targets_roll_id",
                table: "roll_request_targets",
                column: "roll_id");

            migrationBuilder.CreateIndex(
                name: "ix_roll_request_targets_user_id",
                table: "roll_request_targets",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_roll_requests_aberto",
                table: "roll_requests",
                column: "campaign_id",
                unique: true,
                filter: "status = 'aberto'");

            migrationBuilder.CreateIndex(
                name: "ix_roll_requests_created_at",
                table: "roll_requests",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "ix_roll_requests_criado_por",
                table: "roll_requests",
                column: "criado_por");

            migrationBuilder.AddForeignKey(
                name: "fk_dice_rolls_roll_requests_pedido_id",
                table: "dice_rolls",
                column: "pedido_id",
                principalTable: "roll_requests",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_dice_rolls_roll_requests_pedido_id",
                table: "dice_rolls");

            migrationBuilder.DropTable(
                name: "roll_request_targets");

            migrationBuilder.DropTable(
                name: "roll_requests");

            migrationBuilder.DropIndex(
                name: "ix_dice_rolls_pedido_id",
                table: "dice_rolls");

            migrationBuilder.DropColumn(
                name: "modo_bandeja",
                table: "campaigns");
        }
    }
}
