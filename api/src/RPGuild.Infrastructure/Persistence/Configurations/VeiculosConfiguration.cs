using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Veiculos;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class VeiculoDoGrupoConfiguration : IEntityTypeConfiguration<VeiculoDoGrupo>
{
    public void Configure(EntityTypeBuilder<VeiculoDoGrupo> builder)
    {
        builder.ToTable("campaign_vehicles");

        builder.HasKey(v => v.Id);
        builder.Property(v => v.Id).ValueGeneratedNever();
        builder.Property(v => v.Nome).HasColumnName("name").HasMaxLength(VeiculoDoGrupo.NomeTamanhoMaximo).IsRequired();
        builder.Property(v => v.Dados).HasColumnName("data").HasColumnType("jsonb").IsRequired();
        builder.Property(v => v.Batalha).HasColumnName("battle").HasColumnType("jsonb").IsRequired();

        builder.HasIndex(v => v.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(v => v.CampaignId)
            .HasConstraintName("fk_campaign_vehicles_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
