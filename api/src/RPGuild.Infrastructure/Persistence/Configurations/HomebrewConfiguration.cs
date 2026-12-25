using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Homebrew;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class HomebrewConfiguration : IEntityTypeConfiguration<CriacaoDaCampanha>
{
    public void Configure(EntityTypeBuilder<CriacaoDaCampanha> builder)
    {
        builder.ToTable("campaign_homebrew");

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();
        builder.Property(c => c.Tipo).HasColumnName("type").HasMaxLength(CriacaoDaCampanha.TipoTamanhoMaximo).IsRequired();
        builder.Property(c => c.Nome).HasColumnName("name").HasMaxLength(CriacaoDaCampanha.NomeTamanhoMaximo).IsRequired();
        builder.Property(c => c.Payload).HasColumnName("payload").HasColumnType("jsonb").IsRequired();
        builder.Property(c => c.Liberada).HasColumnName("visible");

        builder.HasIndex(c => c.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(c => c.CampaignId)
            .HasConstraintName("fk_campaign_homebrew_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
