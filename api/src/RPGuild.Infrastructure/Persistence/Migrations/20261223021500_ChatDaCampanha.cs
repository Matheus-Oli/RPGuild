using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ChatDaCampanha : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "campaign_id",
                table: "conversations",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_conversations_campaign_id",
                table: "conversations",
                column: "campaign_id",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "fk_conversations_campaigns_campaign_id",
                table: "conversations",
                column: "campaign_id",
                principalTable: "campaigns",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            // As campanhas que já existem ganham o chat, com o mestre e os jogadores dentro.
            migrationBuilder.Sql(
                """
                INSERT INTO conversations (id, campaign_id, created_at, activity_at)
                SELECT gen_random_uuid(), id, created_at, created_at FROM campaigns;

                INSERT INTO conversation_members (conversation_id, user_id, joined_at, read_until)
                SELECT v.id, p.user_id, v.created_at, now()
                FROM conversations v
                JOIN (
                    SELECT id AS campaign_id, owner_id AS user_id FROM campaigns
                    UNION
                    SELECT campaign_id, user_id FROM campaign_members
                ) p ON p.campaign_id = v.campaign_id;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Sem a coluna, os chats das campanhas virariam grupos.
            migrationBuilder.Sql("DELETE FROM conversations WHERE campaign_id IS NOT NULL;");

            migrationBuilder.DropForeignKey(
                name: "fk_conversations_campaigns_campaign_id",
                table: "conversations");

            migrationBuilder.DropIndex(
                name: "ix_conversations_campaign_id",
                table: "conversations");

            migrationBuilder.DropColumn(
                name: "campaign_id",
                table: "conversations");
        }
    }
}
