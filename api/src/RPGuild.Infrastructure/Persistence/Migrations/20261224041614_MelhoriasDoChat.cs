using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class MelhoriasDoChat : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "addressee_alias",
                table: "friendships",
                type: "character varying(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "requester_alias",
                table: "friendships",
                type: "character varying(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "image_path",
                table: "conversations",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "card_campaign_id",
                table: "conversation_messages",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "card_name",
                table: "conversation_messages",
                type: "character varying(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "card_ref_id",
                table: "conversation_messages",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "card_roll",
                table: "conversation_messages",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "card_type",
                table: "conversation_messages",
                type: "character varying(10)",
                maxLength: 10,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "edited_at",
                table: "conversation_messages",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<List<Guid>>(
                name: "mentions",
                table: "conversation_messages",
                type: "uuid[]",
                nullable: false,
                defaultValueSql: "'{}'::uuid[]");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "pinned_at",
                table: "conversation_messages",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "reply_to_id",
                table: "conversation_messages",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "is_muted",
                table: "conversation_members",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "conversation_message_reactions",
                columns: table => new
                {
                    message_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    emoji = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_conversation_message_reactions", x => new { x.message_id, x.user_id });
                    table.ForeignKey(
                        name: "fk_conversation_message_reactions_message_id",
                        column: x => x.message_id,
                        principalTable: "conversation_messages",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_conversation_message_reactions_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_conversation_messages_pinned",
                table: "conversation_messages",
                column: "conversation_id",
                filter: "pinned_at IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_conversation_messages_reply_to_id",
                table: "conversation_messages",
                column: "reply_to_id");

            migrationBuilder.CreateIndex(
                name: "ix_conversation_message_reactions_user_id",
                table: "conversation_message_reactions",
                column: "user_id");

            migrationBuilder.AddForeignKey(
                name: "fk_conversation_messages_reply_to_id",
                table: "conversation_messages",
                column: "reply_to_id",
                principalTable: "conversation_messages",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_conversation_messages_reply_to_id",
                table: "conversation_messages");

            migrationBuilder.DropTable(
                name: "conversation_message_reactions");

            migrationBuilder.DropIndex(
                name: "ix_conversation_messages_pinned",
                table: "conversation_messages");

            migrationBuilder.DropIndex(
                name: "ix_conversation_messages_reply_to_id",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "addressee_alias",
                table: "friendships");

            migrationBuilder.DropColumn(
                name: "requester_alias",
                table: "friendships");

            migrationBuilder.DropColumn(
                name: "image_path",
                table: "conversations");

            migrationBuilder.DropColumn(
                name: "card_campaign_id",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "card_name",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "card_ref_id",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "card_roll",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "card_type",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "edited_at",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "mentions",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "pinned_at",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "reply_to_id",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "is_muted",
                table: "conversation_members");
        }
    }
}
