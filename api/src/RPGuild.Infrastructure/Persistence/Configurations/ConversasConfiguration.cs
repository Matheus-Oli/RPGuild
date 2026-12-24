using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Conversas;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class ConversaConfiguration : IEntityTypeConfiguration<Conversa>
{
    public void Configure(EntityTypeBuilder<Conversa> builder)
    {
        builder.ToTable("conversations");

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();
        builder.Property(c => c.Nome).HasColumnName("name").HasMaxLength(Conversa.NomeTamanhoMaximo);
        builder.Property(c => c.ChaveDoPar).HasColumnName("pair_key").HasMaxLength(64);
        builder.Property(c => c.CampanhaId).HasColumnName("campaign_id");
        builder.Property(c => c.FotoPath).HasColumnName("image_path").HasMaxLength(200);
        builder.Property(c => c.AtividadeEm).HasColumnName("activity_at");
        builder.Ignore(c => c.EhGrupo);

        // Uma conversa só por par de amigos (os grupos têm a chave nula, que não entra na conta).
        builder.HasIndex(c => c.ChaveDoPar).IsUnique();

        // Um chat por campanha, apagado junto com ela.
        builder.HasIndex(c => c.CampanhaId).IsUnique();
        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(c => c.CampanhaId)
            .HasConstraintName("fk_conversations_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Quem apaga a conta já passou o grupo adiante; o set null é só a rede de segurança.
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(c => c.OwnerId)
            .HasConstraintName("fk_conversations_users_owner_id")
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public sealed class ParticipanteDaConversaConfiguration : IEntityTypeConfiguration<ParticipanteDaConversa>
{
    /// <summary>
    /// Nome da PK (conversation_id, user_id), dado pela convenção snake_case.
    /// </summary>
    public const string ChavePrimaria = "pk_conversation_members";

    public void Configure(EntityTypeBuilder<ParticipanteDaConversa> builder)
    {
        builder.ToTable("conversation_members");

        builder.HasKey(p => new { p.ConversaId, p.UserId });
        builder.Property(p => p.ConversaId).HasColumnName("conversation_id");
        builder.Property(p => p.EntrouEm).HasColumnName("joined_at");
        builder.Property(p => p.LidaAte).HasColumnName("read_until");
        builder.Property(p => p.Silenciada).HasColumnName("is_muted").HasDefaultValue(false);

        builder.HasIndex(p => p.UserId);

        builder.HasOne<Conversa>()
            .WithMany()
            .HasForeignKey(p => p.ConversaId)
            .HasConstraintName("fk_conversation_members_conversation_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(p => p.UserId)
            .HasConstraintName("fk_conversation_members_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class MensagemDaConversaConfiguration : IEntityTypeConfiguration<MensagemDaConversa>
{
    public void Configure(EntityTypeBuilder<MensagemDaConversa> builder)
    {
        builder.ToTable("conversation_messages");

        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).ValueGeneratedNever();
        builder.Property(m => m.ConversaId).HasColumnName("conversation_id");
        builder.Property(m => m.AutorId).HasColumnName("author_id");
        builder.Property(m => m.Tipo).HasColumnName("type").HasMaxLength(20).IsRequired();
        builder.Property(m => m.Texto).HasColumnName("text").HasMaxLength(MensagemDaConversa.TextoTamanhoMaximo).IsRequired();
        builder.Property(m => m.ApagadaEm).HasColumnName("deleted_at");
        builder.Property(m => m.EditadaEm).HasColumnName("edited_at");
        builder.Property(m => m.FixadaEm).HasColumnName("pinned_at");
        builder.Property(m => m.RespostaAId).HasColumnName("reply_to_id");
        builder.Property(m => m.DatasDaEnquete).HasColumnName("poll_dates");
        builder.Property(m => m.EnqueteEncerradaEm).HasColumnName("poll_closed_at");
        builder.Property(m => m.Mencionados).HasColumnName("mentions").HasDefaultValueSql("'{}'::uuid[]").IsRequired();

        builder.OwnsOne(m => m.Foto, foto =>
        {
            foto.Property(f => f.Path).HasColumnName("image_path").HasMaxLength(200).IsRequired();
            foto.Property(f => f.Largura).HasColumnName("image_width");
            foto.Property(f => f.Altura).HasColumnName("image_height");
            foto.HasIndex(f => f.Path).HasDatabaseName("ix_conversation_messages_image_path");
        });

        builder.OwnsOne(m => m.Cartao, cartao =>
        {
            cartao.Property(c => c.Tipo).HasColumnName("card_type").HasMaxLength(10).IsRequired();
            cartao.Property(c => c.ReferenciaId).HasColumnName("card_ref_id");
            cartao.Property(c => c.CampanhaId).HasColumnName("card_campaign_id");
            cartao.Property(c => c.Nome).HasColumnName("card_name").HasMaxLength(300).IsRequired();
            cartao.Property(c => c.Rolagem).HasColumnName("card_roll").HasColumnType("jsonb");
        });

        // A página da conversa (as mais novas primeiro) e a contagem das não lidas.
        builder.HasIndex(m => new { m.ConversaId, m.CreatedAt, m.Id }).IsDescending(false, true, true);

        builder.HasOne<Conversa>()
            .WithMany()
            .HasForeignKey(m => m.ConversaId)
            .HasConstraintName("fk_conversation_messages_conversation_id")
            .OnDelete(DeleteBehavior.Cascade);

        // As fixadas de uma conversa são poucas; o índice só guarda elas.
        builder.HasIndex(m => m.ConversaId)
            .HasDatabaseName("ix_conversation_messages_pinned")
            .HasFilter("pinned_at IS NOT NULL");

        builder.HasIndex(m => m.RespostaAId);
        builder.HasOne<MensagemDaConversa>()
            .WithMany()
            .HasForeignKey(m => m.RespostaAId)
            .HasConstraintName("fk_conversation_messages_reply_to_id")
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(m => m.AutorId)
            .HasConstraintName("fk_conversation_messages_users_author_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ReacaoDaMensagemConfiguration : IEntityTypeConfiguration<ReacaoDaMensagem>
{
    public void Configure(EntityTypeBuilder<ReacaoDaMensagem> builder)
    {
        builder.ToTable("conversation_message_reactions");

        builder.HasKey(r => new { r.MensagemId, r.UserId });
        builder.Property(r => r.MensagemId).HasColumnName("message_id");
        builder.Property(r => r.Emoji).HasColumnName("emoji").HasMaxLength(ReacaoDaMensagem.EmojiTamanhoMaximo).IsRequired();
        builder.HasIndex(r => r.UserId);

        builder.HasOne<MensagemDaConversa>()
            .WithMany()
            .HasForeignKey(r => r.MensagemId)
            .HasConstraintName("fk_conversation_message_reactions_message_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(r => r.UserId)
            .HasConstraintName("fk_conversation_message_reactions_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class VotoNaEnqueteConfiguration : IEntityTypeConfiguration<VotoNaEnquete>
{
    public void Configure(EntityTypeBuilder<VotoNaEnquete> builder)
    {
        builder.ToTable("conversation_poll_votes");

        builder.HasKey(v => new { v.MensagemId, v.UserId, v.Opcao });
        builder.Property(v => v.MensagemId).HasColumnName("message_id");
        builder.Property(v => v.Opcao).HasColumnName("option");
        builder.Property(v => v.Resposta).HasColumnName("answer").HasMaxLength(5).IsRequired();
        builder.HasIndex(v => v.UserId);

        builder.HasOne<MensagemDaConversa>()
            .WithMany()
            .HasForeignKey(v => v.MensagemId)
            .HasConstraintName("fk_conversation_poll_votes_message_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(v => v.UserId)
            .HasConstraintName("fk_conversation_poll_votes_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
