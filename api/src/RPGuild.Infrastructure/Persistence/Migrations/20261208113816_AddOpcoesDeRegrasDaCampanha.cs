using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddOpcoesDeRegrasDaCampanha : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "rule_options",
                table: "campaigns",
                type: "jsonb",
                nullable: false,
                defaultValueSql: "'{\"allowRolledAbilities\":false,\"allowRolledHp\":false,\"optionalRules\":[]}'::jsonb");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "rule_options",
                table: "campaigns");
        }
    }
}
