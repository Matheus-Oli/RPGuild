using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Tecnosferas;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class EsferaDoBauConfiguration : IEntityTypeConfiguration<EsferaDoBau>
{
    public void Configure(EntityTypeBuilder<EsferaDoBau> builder)
    {
        builder.ToTable(
            "campaign_technospheres",
            tabela => tabela.HasCheckConstraint("ck_campaign_technospheres_kind", "kind IN ('mnemosphere', 'hoplosphere')"));

        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).ValueGeneratedNever();
        builder.Property(e => e.Tipo).HasColumnName("kind").HasMaxLength(12).IsRequired();
        builder.Property(e => e.Nome).HasColumnName("name").HasMaxLength(EsferaDoBau.NomeTamanhoMaximo).IsRequired();
        builder.Property(e => e.Payload).HasColumnName("payload").HasColumnType("jsonb").IsRequired();

        builder.HasIndex(e => e.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(e => e.CampaignId)
            .HasConstraintName("fk_campaign_technospheres_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
