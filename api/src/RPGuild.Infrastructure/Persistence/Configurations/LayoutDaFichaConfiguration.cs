using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Fichas;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class LayoutDaFichaConfiguration : IEntityTypeConfiguration<LayoutDaFicha>
{
    public void Configure(EntityTypeBuilder<LayoutDaFicha> builder)
    {
        builder.ToTable("character_layouts");

        builder.HasKey(l => new { l.UserId, l.CharacterId });

        builder.Property(l => l.Layout).HasColumnType("jsonb").IsRequired();

        // Nome fixo: esta configuração roda antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(l => l.UserId)
            .HasConstraintName("fk_character_layouts_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Ficha>()
            .WithMany()
            .HasForeignKey(l => l.CharacterId)
            .HasConstraintName("fk_character_layouts_characters_character_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
