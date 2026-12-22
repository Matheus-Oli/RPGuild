using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Application.Documentos;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Documentos;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class PastaConfiguration : IEntityTypeConfiguration<Pasta>
{
    public void Configure(EntityTypeBuilder<Pasta> builder)
    {
        builder.ToTable("folders");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedNever();
        builder.Property(p => p.Nome).HasMaxLength(RegrasDeDocumento.NomeDaPastaTamanhoMaximo).IsRequired();

        // A árvore de cada usuário na campanha.
        builder.HasIndex(p => new { p.CampaignId, p.OwnerId });

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(p => p.CampaignId)
            .HasConstraintName("fk_folders_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Restrict: as pastas só trocam de dono ou somem por decisão do mestre (saída de player), nunca em cascata.
        // Nome fixo: esta configuração pode rodar antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(p => p.OwnerId)
            .HasConstraintName("fk_folders_users_owner_id")
            .OnDelete(DeleteBehavior.Restrict);

        // Excluir a pasta leva as subpastas junto.
        builder.HasOne<Pasta>()
            .WithMany()
            .HasForeignKey(p => p.ParentId)
            .HasConstraintName("fk_folders_folders_parent_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class DocumentoConfiguration : IEntityTypeConfiguration<Documento>
{
    /// <summary>
    /// No máximo um diário por campanha.
    /// </summary>
    public const string IndiceDiario = "ix_documents_diario";

    public void Configure(EntityTypeBuilder<Documento> builder)
    {
        builder.ToTable("documents");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).ValueGeneratedNever();
        builder.Property(d => d.Titulo).HasMaxLength(RegrasDeDocumento.TituloTamanhoMaximo).IsRequired();
        builder.Property(d => d.Conteudo).HasColumnType("jsonb").IsRequired();

        // Guardada como texto: private, public.
        builder.Property(d => d.Visibilidade)
            .HasConversion(v => v.Texto(), texto => RegrasDeDocumento.Visibilidade(texto)!.Value)
            .HasMaxLength(10)
            .IsRequired();

        // uuid[], sem FK: a remoção do jogador (e a exclusão da conta, que passa por ela) tira o id das listas. O default
        // preenche os documentos que já existiam.
        builder.Property(d => d.VisivelPara).HasDefaultValueSql("'{}'::uuid[]").IsRequired();

        builder.HasIndex(d => new { d.CampaignId, d.OwnerId });

        builder.HasIndex(d => d.CampaignId)
            .IsUnique()
            .HasFilter("diario")
            .HasDatabaseName(IndiceDiario);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(d => d.CampaignId)
            .HasConstraintName("fk_documents_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Restrict, como nas pastas.
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(d => d.OwnerId)
            .HasConstraintName("fk_documents_users_owner_id")
            .OnDelete(DeleteBehavior.Restrict);

        // Excluir a pasta leva os documentos dela junto.
        builder.HasOne<Pasta>()
            .WithMany()
            .HasForeignKey(d => d.FolderId)
            .HasConstraintName("fk_documents_folders_folder_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
