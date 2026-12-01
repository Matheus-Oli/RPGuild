using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Tours;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class TourVistoConfiguration : IEntityTypeConfiguration<TourVisto>
{
    public void Configure(EntityTypeBuilder<TourVisto> builder)
    {
        builder.ToTable("user_tours");

        builder.HasKey(t => new { t.UserId, t.Tour });

        builder.Property(t => t.Tour).HasMaxLength(30);

        // Nome fixo: esta configuração roda antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(t => t.UserId)
            .HasConstraintName("fk_user_tours_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
