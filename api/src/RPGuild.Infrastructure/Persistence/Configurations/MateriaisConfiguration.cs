using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Fichas;
using RPGuild.Domain.Materiais;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class MaterialDaCampanhaConfiguration : IEntityTypeConfiguration<MaterialDaCampanha>
{
    public void Configure(EntityTypeBuilder<MaterialDaCampanha> builder)
    {
        builder.ToTable(
            "campaign_materials",
            tabela =>
            {
                tabela.HasCheckConstraint("ck_campaign_materials_unit_value", "unit_value >= 0");
                tabela.HasCheckConstraint("ck_campaign_materials_quantity", $"quantity >= 0 AND quantity <= {MaterialDaCampanha.QuantidadeMaxima}");
            });

        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).ValueGeneratedNever();
        builder.Property(m => m.Nome).HasColumnName("name").HasMaxLength(MaterialDaCampanha.NomeTamanhoMaximo).IsRequired();
        builder.Property(m => m.ValorUnitario).HasColumnName("unit_value");
        builder.Property(m => m.Quantidade).HasColumnName("quantity");
        builder.Property(m => m.Nota).HasColumnName("note").HasMaxLength(MaterialDaCampanha.NotaTamanhoMaximo).IsRequired();

        builder.HasIndex(m => m.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(m => m.CampaignId)
            .HasConstraintName("fk_campaign_materials_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class PedidoDeFabricacaoConfiguration : IEntityTypeConfiguration<PedidoDeFabricacao>
{
    public void Configure(EntityTypeBuilder<PedidoDeFabricacao> builder)
    {
        builder.ToTable(
            "crafting_requests",
            tabela =>
            {
                tabela.HasCheckConstraint("ck_crafting_requests_status", "status IN ('pending', 'approved', 'rejected')");
                tabela.HasCheckConstraint("ck_crafting_requests_crafter_kind", "crafter_kind IN ('npc', 'artifact', 'pc')");
            });

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedNever();
        builder.Property(p => p.CharacterId).HasColumnName("character_id");
        builder.Property(p => p.RequesterId).HasColumnName("requester_id");
        builder.Property(p => p.NomeDoItem).HasColumnName("item_name").HasMaxLength(120).IsRequired();
        builder.Property(p => p.Custo).HasColumnName("cost");
        builder.Property(p => p.TipoDeArtesao).HasColumnName("crafter_kind").HasMaxLength(10).IsRequired();
        builder.Property(p => p.NotaDoArtesao).HasColumnName("crafter_note").HasMaxLength(80).IsRequired();
        builder.Property(p => p.Taxa).HasColumnName("fee");
        builder.Property(p => p.Materiais).HasColumnName("materials").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.Itens).HasColumnName("items").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.Nota).HasColumnName("note").HasMaxLength(300).IsRequired();
        builder.Property(p => p.Status).HasColumnName("status").HasMaxLength(10).IsRequired();
        builder.Property(p => p.NotaDaDecisao).HasColumnName("decision_note").HasMaxLength(200).IsRequired();
        builder.Property(p => p.DecidedAt).HasColumnName("decided_at");
        builder.Ignore(p => p.EstaPendente);

        // A lista da campanha (mais novos primeiro) e os pendentes de uma ficha.
        builder.HasIndex(p => new { p.CampaignId, p.CreatedAt });
        builder.HasIndex(p => new { p.CharacterId, p.Status });

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(p => p.CampaignId)
            .HasConstraintName("fk_crafting_requests_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Ficha>()
            .WithMany()
            .HasForeignKey(p => p.CharacterId)
            .HasConstraintName("fk_crafting_requests_characters_character_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Restrict, como a ficha: o dono só some pela decisão do mestre na saída do jogador, e aí a ficha vai junto.
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(p => p.RequesterId)
            .HasConstraintName("fk_crafting_requests_users_requester_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}
