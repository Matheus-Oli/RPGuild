using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.ItensDaCampanha;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class ItemDaCampanhaConfiguration : IEntityTypeConfiguration<ItemDaCampanha>
{
    public void Configure(EntityTypeBuilder<ItemDaCampanha> builder)
    {
        builder.ToTable("campaign_items");

        builder.HasKey(i => i.Id);
        builder.Property(i => i.Id).ValueGeneratedNever();
        builder.Property(i => i.Nome).HasColumnName("name").HasMaxLength(ItemDaCampanha.NomeTamanhoMaximo).IsRequired();
        builder.Property(i => i.Payload).HasColumnName("payload").HasColumnType("jsonb").IsRequired();

        builder.HasIndex(i => i.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(i => i.CampaignId)
            .HasConstraintName("fk_campaign_items_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
