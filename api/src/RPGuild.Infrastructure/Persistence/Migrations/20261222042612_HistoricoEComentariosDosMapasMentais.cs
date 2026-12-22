using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class HistoricoEComentariosDosMapasMentais : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "last_editor_name",
                table: "campaign_mind_maps",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "campaign_mind_map_comments",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    mind_map_id = table.Column<Guid>(type: "uuid", nullable: false),
                    node_id = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    author_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    text = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_campaign_mind_map_comments", x => x.id);
                    table.ForeignKey(
                        name: "fk_campaign_mind_map_comments_mind_map_id",
                        column: x => x.mind_map_id,
                        principalTable: "campaign_mind_maps",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_campaign_mind_map_comments_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "campaign_mind_map_versions",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    mind_map_id = table.Column<Guid>(type: "uuid", nullable: false),
                    content = table.Column<string>(type: "jsonb", nullable: false),
                    author_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    changed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_campaign_mind_map_versions", x => x.id);
                    table.ForeignKey(
                        name: "fk_campaign_mind_map_versions_mind_map_id",
                        column: x => x.mind_map_id,
                        principalTable: "campaign_mind_maps",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_campaign_mind_map_comments_mind_map_id_created_at",
                table: "campaign_mind_map_comments",
                columns: new[] { "mind_map_id", "created_at" });

            migrationBuilder.CreateIndex(
                name: "ix_campaign_mind_map_comments_user_id",
                table: "campaign_mind_map_comments",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_campaign_mind_map_versions_mind_map_id_created_at",
                table: "campaign_mind_map_versions",
                columns: new[] { "mind_map_id", "created_at" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "campaign_mind_map_comments");

            migrationBuilder.DropTable(
                name: "campaign_mind_map_versions");

            migrationBuilder.DropColumn(
                name: "last_editor_name",
                table: "campaign_mind_maps");
        }
    }
}
