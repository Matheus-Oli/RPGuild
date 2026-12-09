using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class PreferenciasNaCampanhaConfiguration : IEntityTypeConfiguration<PreferenciasNaCampanha>
{
    public void Configure(EntityTypeBuilder<PreferenciasNaCampanha> builder)
    {
        builder.ToTable("campaign_preferences");

        builder.HasKey(p => new { p.UserId, p.CampaignId });

        builder.Property(p => p.UsarTemaDoSistema).HasColumnName("use_system_theme").HasDefaultValue(true).HasSentinel(true);

        // Nome fixo: esta configuração roda antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(p => p.UserId)
            .HasConstraintName("fk_campaign_preferences_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(p => p.CampaignId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
