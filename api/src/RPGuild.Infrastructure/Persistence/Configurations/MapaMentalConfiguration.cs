using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.MapasMentais;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class MapaMentalConfiguration : IEntityTypeConfiguration<MapaMental>
{
    public void Configure(EntityTypeBuilder<MapaMental> builder)
    {
        builder.ToTable("campaign_mind_maps");

        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).ValueGeneratedNever();
        builder.Property(m => m.Nome).HasColumnName("name").HasMaxLength(MapaMental.NomeTamanhoMaximo).IsRequired();
        builder.Property(m => m.Travado).HasColumnName("locked");
        builder.Property(m => m.Conteudo).HasColumnName("content").HasColumnType("jsonb").IsRequired();
        builder.Property(m => m.Versao).HasColumnName("version");

        builder.Property(m => m.UltimoEditorNome).HasColumnName("last_editor_name").HasMaxLength(100);

        builder.HasIndex(m => m.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(m => m.CampaignId)
            .HasConstraintName("fk_campaign_mind_maps_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class VersaoDoMapaMentalConfiguration : IEntityTypeConfiguration<VersaoDoMapaMental>
{
    public void Configure(EntityTypeBuilder<VersaoDoMapaMental> builder)
    {
        builder.ToTable("campaign_mind_map_versions");

        builder.HasKey(v => v.Id);
        builder.Property(v => v.Id).ValueGeneratedNever();
        builder.Property(v => v.MapaId).HasColumnName("mind_map_id");
        builder.Property(v => v.Conteudo).HasColumnName("content").HasColumnType("jsonb").IsRequired();
        builder.Property(v => v.AutorNome).HasColumnName("author_name").HasMaxLength(100);
        builder.Property(v => v.MudadoEm).HasColumnName("changed_at");

        builder.HasIndex(v => new { v.MapaId, v.CreatedAt });

        builder.HasOne<MapaMental>()
            .WithMany()
            .HasForeignKey(v => v.MapaId)
            .HasConstraintName("fk_campaign_mind_map_versions_mind_map_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ComentarioDoMapaMentalConfiguration : IEntityTypeConfiguration<ComentarioDoMapaMental>
{
    public void Configure(EntityTypeBuilder<ComentarioDoMapaMental> builder)
    {
        builder.ToTable("campaign_mind_map_comments");

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();
        builder.Property(c => c.MapaId).HasColumnName("mind_map_id");
        builder.Property(c => c.NoId).HasColumnName("node_id").HasMaxLength(40).IsRequired();
        builder.Property(c => c.AutorNome).HasColumnName("author_name").HasMaxLength(100).IsRequired();
        builder.Property(c => c.Texto).HasColumnName("text").HasMaxLength(ComentarioDoMapaMental.TextoTamanhoMaximo).IsRequired();

        builder.HasIndex(c => new { c.MapaId, c.CreatedAt });

        builder.HasOne<MapaMental>()
            .WithMany()
            .HasForeignKey(c => c.MapaId)
            .HasConstraintName("fk_campaign_mind_map_comments_mind_map_id")
            .OnDelete(DeleteBehavior.Cascade);

        // O comentário fica depois que o autor exclui a conta, com o nome gravado nele.
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(c => c.UserId)
            .HasConstraintName("fk_campaign_mind_map_comments_users_user_id")
            .OnDelete(DeleteBehavior.SetNull);
    }
}
