using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class AtividadeDaCampanhaConfiguration : IEntityTypeConfiguration<AtividadeDaCampanha>
{
    public void Configure(EntityTypeBuilder<AtividadeDaCampanha> builder)
    {
        builder.ToTable("campaign_activities");

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).ValueGeneratedNever();
        builder.Property(a => a.Tipo).HasMaxLength(40).IsRequired();
        builder.Property(a => a.Dados).HasColumnType("jsonb").IsRequired();

        // As últimas da campanha.
        builder.HasIndex(a => new { a.CampaignId, a.CreatedAt })
            .IsDescending(false, true);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(a => a.CampaignId)
            .HasConstraintName("fk_campaign_activities_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Nome fixo: esta configuração roda antes da que renomeia a tabela de usuários para "users".
        // Set null: a atividade fica na campanha depois que o autor exclui a conta, com o nome gravado no snapshot.
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(a => a.UserId)
            .HasConstraintName("fk_campaign_activities_users_user_id")
            .OnDelete(DeleteBehavior.SetNull);
    }
}
