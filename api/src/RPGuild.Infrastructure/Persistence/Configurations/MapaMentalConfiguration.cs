using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.MapasMentais;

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

        builder.HasIndex(m => m.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(m => m.CampaignId)
            .HasConstraintName("fk_campaign_mind_maps_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
