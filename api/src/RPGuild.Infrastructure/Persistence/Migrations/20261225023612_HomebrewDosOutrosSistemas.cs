using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class HomebrewDosOutrosSistemas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "name",
                table: "campaign_homebrew",
                type: "character varying(80)",
                maxLength: 80,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(60)",
                oldMaxLength: 60);

            // Uma chave só para todos os sistemas. No D&D, o homebrew nasce ligado onde os itens do grupo estavam em uso.
            migrationBuilder.Sql("""
                UPDATE campaigns SET rule_options = jsonb_set(rule_options, '{optionalRules}',
                    (rule_options->'optionalRules') - 'coc.homebrew' || '["homebrew"]'::jsonb)
                WHERE rule_options->'optionalRules' ? 'coc.homebrew';

                UPDATE campaigns SET rule_options = jsonb_set(rule_options, '{optionalRules}',
                    (rule_options->'optionalRules') - 'groupItems' || '["homebrew"]'::jsonb)
                WHERE system_id = 1
                    AND (rule_options->'optionalRules' ? 'groupItems'
                        OR EXISTS (SELECT 1 FROM campaign_items i WHERE i.campaign_id = campaigns.id));
                """);

            // Os itens que o mestre já tinha deixado para os jogadores vão para o homebrew, liberados.
            migrationBuilder.Sql("""
                INSERT INTO campaign_homebrew (id, campaign_id, type, name, payload, visible, created_at, updated_at)
                SELECT id, campaign_id, 'item', name, payload, TRUE, created_at, updated_at FROM campaign_items;
                """);

            migrationBuilder.DropTable(
                name: "campaign_items");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE campaign_homebrew SET name = left(name, 60) WHERE length(name) > 60;");

            migrationBuilder.AlterColumn<string>(
                name: "name",
                table: "campaign_homebrew",
                type: "character varying(60)",
                maxLength: 60,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(80)",
                oldMaxLength: 80);

            migrationBuilder.CreateTable(
                name: "campaign_items",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    campaign_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    payload = table.Column<string>(type: "jsonb", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_campaign_items", x => x.id);
                    table.ForeignKey(
                        name: "fk_campaign_items_campaigns_campaign_id",
                        column: x => x.campaign_id,
                        principalTable: "campaigns",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_campaign_items_campaign_id",
                table: "campaign_items",
                column: "campaign_id");

            migrationBuilder.Sql("""
                INSERT INTO campaign_items (id, campaign_id, name, payload, created_at, updated_at)
                SELECT h.id, h.campaign_id, h.name, h.payload, h.created_at, h.updated_at
                FROM campaign_homebrew h JOIN campaigns c ON c.id = h.campaign_id
                WHERE c.system_id = 1 AND h.type = 'item' AND h.visible;

                DELETE FROM campaign_homebrew h USING campaigns c WHERE c.id = h.campaign_id AND c.system_id <> 4;

                UPDATE campaigns SET rule_options = jsonb_set(rule_options, '{optionalRules}',
                    (rule_options->'optionalRules') - 'homebrew'
                        || CASE system_id WHEN 4 THEN '["coc.homebrew"]'::jsonb WHEN 1 THEN '["groupItems"]'::jsonb ELSE '[]'::jsonb END)
                WHERE rule_options->'optionalRules' ? 'homebrew';
                """);
        }
    }
}
