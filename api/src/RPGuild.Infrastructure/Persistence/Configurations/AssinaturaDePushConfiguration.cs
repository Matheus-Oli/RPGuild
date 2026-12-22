using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Notificacoes;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class AssinaturaDePushConfiguration : IEntityTypeConfiguration<AssinaturaDePush>
{
    public void Configure(EntityTypeBuilder<AssinaturaDePush> builder)
    {
        builder.ToTable("push_subscriptions");

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).ValueGeneratedNever();
        builder.Property(a => a.Endereco).HasColumnName("endpoint").HasMaxLength(AssinaturaDePush.EnderecoTamanhoMaximo);
        builder.Property(a => a.ChaveP256dh).HasColumnName("p256dh").HasMaxLength(100);
        builder.Property(a => a.ChaveAuth).HasColumnName("auth").HasMaxLength(100);

        builder.HasIndex(a => a.Endereco).IsUnique();
        builder.HasIndex(a => a.UserId);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(a => a.UserId)
            .HasConstraintName("fk_push_subscriptions_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
