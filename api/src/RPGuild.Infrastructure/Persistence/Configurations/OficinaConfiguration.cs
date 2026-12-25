using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Homebrew;
using RPGuild.Domain.Oficina;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class ItemDaOficinaConfiguration : IEntityTypeConfiguration<ItemDaOficina>
{
    public void Configure(EntityTypeBuilder<ItemDaOficina> builder)
    {
        builder.ToTable("workshop_items");

        builder.HasKey(i => i.Id);
        builder.Property(i => i.Id).ValueGeneratedNever();
        builder.Property(i => i.Tipo).HasColumnName("type").HasMaxLength(CriacaoDaCampanha.TipoTamanhoMaximo).IsRequired();
        builder.Property(i => i.Nome).HasColumnName("name").HasMaxLength(CriacaoDaCampanha.NomeTamanhoMaximo).IsRequired();
        builder.Property(i => i.Payload).HasColumnName("payload").HasColumnType("jsonb").IsRequired();
        builder.Property(i => i.Publica).HasColumnName("public");
        builder.Property(i => i.Codigo).HasColumnName("code").HasMaxLength(ItemDaOficina.CodigoTamanho).IsRequired();
        builder.Property(i => i.Versao).HasColumnName("version");
        builder.Property(i => i.RemocaoId).HasColumnName("removal_id");

        builder.HasIndex(i => i.Codigo).IsUnique();
        builder.HasIndex(i => i.UserId);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(i => i.UserId)
            .HasConstraintName("fk_workshop_items_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<SistemaDeJogo>()
            .WithMany()
            .HasForeignKey(i => i.SystemId)
            .HasConstraintName("fk_workshop_items_systems_system_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class ItemSalvoConfiguration : IEntityTypeConfiguration<ItemSalvo>
{
    public void Configure(EntityTypeBuilder<ItemSalvo> builder)
    {
        builder.ToTable("workshop_saves");

        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).ValueGeneratedNever();
        builder.Property(s => s.AutorId).HasColumnName("author_id");
        builder.Property(s => s.Tipo).HasColumnName("type").HasMaxLength(CriacaoDaCampanha.TipoTamanhoMaximo).IsRequired();
        builder.Property(s => s.Nome).HasColumnName("name").HasMaxLength(CriacaoDaCampanha.NomeTamanhoMaximo).IsRequired();
        builder.Property(s => s.Payload).HasColumnName("payload").HasColumnType("jsonb").IsRequired();
        builder.Property(s => s.Versao).HasColumnName("version");
        builder.Property(s => s.Avisado).HasColumnName("notified");

        // Uma cópia por pessoa. O item apagado vira null, e null não conta como repetido.
        builder.HasIndex(s => new { s.UserId, s.ItemId }).IsUnique();

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(s => s.UserId)
            .HasConstraintName("fk_workshop_saves_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.Property(s => s.DeCampanhaCancelada).HasColumnName("from_campaign").HasDefaultValue(false);

        // O autor apagou o item ou a conta: a cópia fica.
        builder.HasOne<ItemDaOficina>()
            .WithMany()
            .HasForeignKey(s => s.ItemId)
            .HasConstraintName("fk_workshop_saves_workshop_items_item_id")
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(s => s.AutorId)
            .HasConstraintName("fk_workshop_saves_users_author_id")
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne<SistemaDeJogo>()
            .WithMany()
            .HasForeignKey(s => s.SystemId)
            .HasConstraintName("fk_workshop_saves_systems_system_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}
