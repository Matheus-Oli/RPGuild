using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Application.Clocks;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Clocks;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class ClockDaCampanhaConfiguration : IEntityTypeConfiguration<ClockDaCampanha>
{
    public void Configure(EntityTypeBuilder<ClockDaCampanha> builder)
    {
        builder.ToTable(
            "campaign_clocks",
            tabela =>
            {
                tabela.HasCheckConstraint(
                    "ck_campaign_clocks_sections",
                    $"sections >= {ClockDaCampanha.SecoesMinimas} AND sections <= {ClockDaCampanha.SecoesMaximas}");
                tabela.HasCheckConstraint("ck_campaign_clocks_filled", "filled >= 0 AND filled <= sections");
                tabela.HasCheckConstraint("ck_campaign_clocks_type", "type IN ('progress', 'threat')");
            });

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();
        builder.Property(c => c.Nome).HasColumnName("name").HasMaxLength(RegrasDosClocks.NomeTamanhoMaximo).IsRequired();
        builder.Property(c => c.Tipo).HasColumnName("type").HasMaxLength(10).IsRequired();
        builder.Property(c => c.Secoes).HasColumnName("sections");
        builder.Property(c => c.Preenchidas).HasColumnName("filled");
        builder.Property(c => c.VisivelParaJogadores).HasColumnName("visible_to_players");
        builder.Property(c => c.Ordem).HasColumnName("position");
        builder.Ignore(c => c.Completo);

        // Os Clocks da campanha, na ordem da lista.
        builder.HasIndex(c => new { c.CampaignId, c.Ordem });

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(c => c.CampaignId)
            .HasConstraintName("fk_campaign_clocks_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
