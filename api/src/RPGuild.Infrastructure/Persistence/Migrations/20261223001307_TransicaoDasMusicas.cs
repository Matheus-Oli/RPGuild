using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class TransicaoDasMusicas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "transition",
                table: "campaign_music_player",
                type: "character varying(5)",
                maxLength: 5,
                nullable: false,
                defaultValue: "cross");

            migrationBuilder.AddColumn<int>(
                name: "transition_ms",
                table: "campaign_music_player",
                type: "integer",
                nullable: false,
                defaultValue: 2500);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "transition",
                table: "campaign_music_player");

            migrationBuilder.DropColumn(
                name: "transition_ms",
                table: "campaign_music_player");
        }
    }
}
