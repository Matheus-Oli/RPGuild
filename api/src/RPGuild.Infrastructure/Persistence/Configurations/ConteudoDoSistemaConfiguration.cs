using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Conteudo;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class ConteudoDoSistemaConfiguration : IEntityTypeConfiguration<ConteudoDoSistema>
{
    public const string Tabela = "system_content";

    /// <summary>
    /// Um registro por (sistema, tipo, slug, origem): é a chave da carga do seed.
    /// </summary>
    public const string IndiceUnico = "ix_system_content_system_id_tipo_slug_origem";

    public void Configure(EntityTypeBuilder<ConteudoDoSistema> builder)
    {
        builder.ToTable(Tabela);

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();
        builder.Property(c => c.Tipo).HasMaxLength(40).IsRequired();
        builder.Property(c => c.Slug).HasMaxLength(120).IsRequired();
        builder.Property(c => c.Nome).HasMaxLength(200).IsRequired();
        builder.Property(c => c.Origem).HasMaxLength(10).IsRequired();
        builder.Property(c => c.Dados).HasColumnType("jsonb").IsRequired();

        builder.HasIndex(c => new { c.SystemId, c.Tipo, c.Slug, c.Origem })
            .IsUnique()
            .HasDatabaseName(IndiceUnico);

        builder.HasOne<SistemaDeJogo>()
            .WithMany()
            .HasForeignKey(c => c.SystemId)
            .HasConstraintName("fk_system_content_game_systems_system_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}
