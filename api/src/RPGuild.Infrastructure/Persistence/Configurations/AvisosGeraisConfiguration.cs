using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.AvisosGerais;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class AvisoGeralConfiguration : IEntityTypeConfiguration<AvisoGeral>
{
    public void Configure(EntityTypeBuilder<AvisoGeral> builder)
    {
        builder.ToTable("announcements");

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).ValueGeneratedNever();
        builder.Property(a => a.Titulo).HasColumnName("title").HasMaxLength(AvisoGeral.TituloTamanhoMaximo).IsRequired();
        builder.Property(a => a.Texto).HasColumnName("text").HasMaxLength(AvisoGeral.TextoTamanhoMaximo).IsRequired();
        builder.Property(a => a.PublicarEm).HasColumnName("publish_at");
        builder.Property(a => a.PublicadoEm).HasColumnName("published_at");
        builder.Property(a => a.RetiradoEm).HasColumnName("removed_at");
    }
}

public sealed class LeituraDoAvisoConfiguration : IEntityTypeConfiguration<LeituraDoAviso>
{
    public void Configure(EntityTypeBuilder<LeituraDoAviso> builder)
    {
        builder.ToTable("announcement_reads");

        builder.HasKey(l => new { l.AvisoId, l.UserId });
        builder.Property(l => l.AvisoId).HasColumnName("announcement_id");
        builder.Property(l => l.LidoEm).HasColumnName("read_at");

        builder.HasOne<AvisoGeral>()
            .WithMany()
            .HasForeignKey(l => l.AvisoId)
            .HasConstraintName("fk_announcement_reads_announcements_announcement_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(l => l.UserId)
            .HasConstraintName("fk_announcement_reads_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
