using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class DadosSalvos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string[]>(
                name: "dados_salvos",
                table: "users",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'");

            // Quem já montou um dado começa com ele na lista.
            migrationBuilder.Sql("UPDATE users SET dados_salvos = ARRAY[dado_personalizado] WHERE dado_personalizado IS NOT NULL;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "dados_salvos",
                table: "users");
        }
    }
}
