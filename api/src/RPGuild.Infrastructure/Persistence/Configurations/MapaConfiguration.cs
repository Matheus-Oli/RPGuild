using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Application.Mapas;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Fichas;
using RPGuild.Domain.Mapas;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class MapaDaCampanhaConfiguration : IEntityTypeConfiguration<MapaDaCampanha>
{
    public void Configure(EntityTypeBuilder<MapaDaCampanha> builder)
    {
        builder.ToTable("campaign_maps");

        builder.HasKey(m => m.CampaignId);
        builder.Property(m => m.CampaignId).ValueGeneratedNever();
        builder.Property(m => m.Ligado).HasColumnName("enabled").HasDefaultValue(false);
        builder.Property(m => m.ImagemPath).HasColumnName("image_path").HasMaxLength(RegrasDoMapa.ImagemPathTamanhoMaximo);
        builder.Ignore(m => m.TemImagem);

        builder.HasOne<Campanha>()
            .WithOne()
            .HasForeignKey<MapaDaCampanha>(m => m.CampaignId)
            .HasConstraintName("fk_campaign_maps_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class AlfineteNoMapaConfiguration : IEntityTypeConfiguration<AlfineteNoMapa>
{
    public void Configure(EntityTypeBuilder<AlfineteNoMapa> builder)
    {
        builder.ToTable(
            "map_pins",
            tabela =>
            {
                tabela.HasCheckConstraint("ck_map_pins_x", "x >= 0 AND x <= 1");
                tabela.HasCheckConstraint("ck_map_pins_y", "y >= 0 AND y <= 1");
            });

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).ValueGeneratedNever();

        // No máximo um alfinete por ficha.
        builder.HasIndex(a => a.CharacterId).IsUnique();

        // Os alfinetes do mapa da campanha.
        builder.HasIndex(a => a.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(a => a.CampaignId)
            .HasConstraintName("fk_map_pins_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Ficha>()
            .WithMany()
            .HasForeignKey(a => a.CharacterId)
            .HasConstraintName("fk_map_pins_characters_character_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
