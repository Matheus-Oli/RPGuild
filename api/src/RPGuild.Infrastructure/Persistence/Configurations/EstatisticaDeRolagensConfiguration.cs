using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Rolagens;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class EstatisticaDeRolagensConfiguration : IEntityTypeConfiguration<EstatisticaDeRolagens>
{
    public void Configure(EntityTypeBuilder<EstatisticaDeRolagens> builder)
    {
        builder.ToTable("roll_stats");

        builder.HasKey(e => new { e.UserId, e.SystemId });

        // Nome fixo: esta configuração pode rodar antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(e => e.UserId)
            .HasConstraintName("fk_roll_stats_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<SistemaDeJogo>()
            .WithMany()
            .HasForeignKey(e => e.SystemId)
            .HasConstraintName("fk_roll_stats_game_systems_system_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}
