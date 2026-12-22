using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.LinksDeConvite;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class LinkDeConviteConfiguration : IEntityTypeConfiguration<LinkDeConvite>
{
    public void Configure(EntityTypeBuilder<LinkDeConvite> builder)
    {
        builder.ToTable("invite_links");

        builder.HasKey(l => l.Id);
        builder.Property(l => l.Id).ValueGeneratedNever();
        builder.Property(l => l.Codigo).HasColumnName("code").HasMaxLength(LinkDeConvite.CodigoTamanho).IsRequired();
        builder.HasIndex(l => l.Codigo).IsUnique();

        // No máximo um link por campanha e um de amizade por pessoa.
        builder.HasIndex(l => l.CampaignId).IsUnique();
        builder.HasIndex(l => l.UserId)
            .IsUnique()
            .HasFilter("campaign_id IS NULL")
            .HasDatabaseName("ix_invite_links_amizade");

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(l => l.UserId)
            .HasConstraintName("fk_invite_links_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(l => l.CampaignId)
            .HasConstraintName("fk_invite_links_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
