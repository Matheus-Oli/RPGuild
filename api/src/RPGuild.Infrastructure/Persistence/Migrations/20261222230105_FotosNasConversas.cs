using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class FotosNasConversas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "image_height",
                table: "conversation_messages",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "image_path",
                table: "conversation_messages",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "image_width",
                table: "conversation_messages",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_conversation_messages_image_path",
                table: "conversation_messages",
                column: "image_path");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_conversation_messages_image_path",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "image_height",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "image_path",
                table: "conversation_messages");

            migrationBuilder.DropColumn(
                name: "image_width",
                table: "conversation_messages");
        }
    }
}
