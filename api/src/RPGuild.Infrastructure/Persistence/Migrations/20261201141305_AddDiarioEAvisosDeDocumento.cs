using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RPGuild.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddDiarioEAvisosDeDocumento : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "aviso_edicao_em",
                table: "documents",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "diario",
                table: "documents",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "publicado_em",
                table: "documents",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_documents_diario",
                table: "documents",
                column: "campaign_id",
                unique: true,
                filter: "diario");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_documents_diario",
                table: "documents");

            migrationBuilder.DropColumn(
                name: "aviso_edicao_em",
                table: "documents");

            migrationBuilder.DropColumn(
                name: "diario",
                table: "documents");

            migrationBuilder.DropColumn(
                name: "publicado_em",
                table: "documents");
        }
    }
}
