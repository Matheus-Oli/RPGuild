using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Contas;
using RPGuild.Domain.Homebrew;
using RPGuild.Domain.Moderacao;
using RPGuild.Domain.Oficina;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class DenunciaConfiguration : IEntityTypeConfiguration<Denuncia>
{
    public void Configure(EntityTypeBuilder<Denuncia> builder)
    {
        builder.ToTable("workshop_reports");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).ValueGeneratedNever();
        builder.Property(d => d.Motivo).HasColumnName("reason").HasMaxLength(20).IsRequired();
        builder.Property(d => d.Texto).HasColumnName("text").HasMaxLength(Denuncia.TextoTamanhoMaximo);
        builder.Property(d => d.DecisaoId).HasColumnName("decision_id");

        // Uma por pessoa em cada criação.
        builder.HasIndex(d => new { d.ItemId, d.UserId }).IsUnique();

        builder.HasOne<ItemDaOficina>()
            .WithMany()
            .HasForeignKey(d => d.ItemId)
            .HasConstraintName("fk_workshop_reports_workshop_items_item_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(d => d.UserId)
            .HasConstraintName("fk_workshop_reports_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<DecisaoDaModeracao>()
            .WithMany()
            .HasForeignKey(d => d.DecisaoId)
            .HasConstraintName("fk_workshop_reports_moderation_decisions_decision_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class DecisaoDaModeracaoConfiguration : IEntityTypeConfiguration<DecisaoDaModeracao>
{
    public void Configure(EntityTypeBuilder<DecisaoDaModeracao> builder)
    {
        builder.ToTable("moderation_decisions");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).ValueGeneratedNever();
        builder.Property(d => d.AutorId).HasColumnName("author_id");
        builder.Property(d => d.Tipo).HasColumnName("type").HasMaxLength(CriacaoDaCampanha.TipoTamanhoMaximo).IsRequired();
        builder.Property(d => d.Nome).HasColumnName("name").HasMaxLength(CriacaoDaCampanha.NomeTamanhoMaximo).IsRequired();
        builder.Property(d => d.Payload).HasColumnName("payload").HasColumnType("jsonb").IsRequired();
        builder.Property(d => d.Acao).HasColumnName("action").HasMaxLength(20).IsRequired();
        builder.Property(d => d.Motivo).HasColumnName("reason").HasMaxLength(20);
        builder.Property(d => d.Comentario).HasColumnName("comment").HasMaxLength(DecisaoDaModeracao.ComentarioTamanhoMaximo);
        builder.Property(d => d.Contestacao).HasColumnName("appeal").HasMaxLength(DecisaoDaModeracao.ContestacaoTamanhoMaximo);
        builder.Property(d => d.ContestadaEm).HasColumnName("appealed_at");
        builder.Property(d => d.ContestacaoAceita).HasColumnName("appeal_accepted");
        builder.Property(d => d.RespostaDaContestacao).HasColumnName("appeal_answer").HasMaxLength(DecisaoDaModeracao.ComentarioTamanhoMaximo);
        builder.Property(d => d.RespondidaEm).HasColumnName("appeal_answered_at");

        builder.HasIndex(d => d.CreatedAt);

        // O autor apagou a criação ou a conta: a decisão fica.
        builder.HasOne<ItemDaOficina>()
            .WithMany()
            .HasForeignKey(d => d.ItemId)
            .HasConstraintName("fk_moderation_decisions_workshop_items_item_id")
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(d => d.AutorId)
            .HasConstraintName("fk_moderation_decisions_users_author_id")
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne<SistemaDeJogo>()
            .WithMany()
            .HasForeignKey(d => d.SystemId)
            .HasConstraintName("fk_moderation_decisions_systems_system_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class AcaoDoAdministradorConfiguration : IEntityTypeConfiguration<AcaoDoAdministrador>
{
    public void Configure(EntityTypeBuilder<AcaoDoAdministrador> builder)
    {
        builder.ToTable("admin_actions");

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).ValueGeneratedNever();
        builder.Property(a => a.Tipo).HasColumnName("type").HasMaxLength(30).IsRequired();
        builder.Property(a => a.Alvo).HasColumnName("target").HasMaxLength(AcaoDoAdministrador.AlvoTamanhoMaximo).IsRequired();
        builder.Property(a => a.AlvoNick).HasColumnName("target_nick").HasMaxLength(Nick.TamanhoMaximo);
        builder.Property(a => a.Motivo).HasColumnName("reason").HasMaxLength(20);
        builder.Property(a => a.Comentario).HasColumnName("comment").HasMaxLength(DecisaoDaModeracao.ComentarioTamanhoMaximo);

        builder.HasIndex(a => a.CreatedAt);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(a => a.AdminId)
            .HasConstraintName("fk_admin_actions_users_admin_id")
            .OnDelete(DeleteBehavior.SetNull);
    }
}
