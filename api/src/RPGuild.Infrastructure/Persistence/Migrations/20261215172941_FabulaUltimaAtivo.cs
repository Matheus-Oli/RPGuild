using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class FabulaUltimaAtivo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "game_systems",
                columns: new[] { "id", "ativo", "nome", "slug" },
                values: new object[] { 6, true, "Fabula Ultima", "fu" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "game_systems",
                keyColumn: "id",
                keyValue: 6);
        }
    }
}
