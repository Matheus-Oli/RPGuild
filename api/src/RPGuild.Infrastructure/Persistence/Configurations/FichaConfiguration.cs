using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Application.Fichas;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Fichas;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class FichaConfiguration : IEntityTypeConfiguration<Ficha>
{
    public void Configure(EntityTypeBuilder<Ficha> builder)
    {
        builder.ToTable("characters");

        builder.HasKey(f => f.Id);
        builder.Property(f => f.Id).ValueGeneratedNever();
        builder.Property(f => f.Nome).HasMaxLength(RegrasDeFicha.NomeTamanhoMaximo).IsRequired();
        builder.Property(f => f.RetratoPath).HasMaxLength(RegrasDeFicha.RetratoPathTamanhoMaximo);
        builder.Property(f => f.Dados).HasColumnType("jsonb").IsRequired();
        builder.Property(f => f.Anotacoes).HasColumnType("jsonb").IsRequired();

        // uuid[], sem FK, como nos documentos: um jogador que saiu só deixa um id sem efeito. Null é a mesa toda.
        builder.Property(f => f.VisivelPara);

        // A lista da campanha.
        builder.HasIndex(f => f.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(f => f.CampaignId)
            .HasConstraintName("fk_characters_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Restrict: a ficha só troca de dono ou some por decisão do mestre (saída de player), nunca em cascata.
        // Nome fixo: esta configuração roda antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(f => f.OwnerId)
            .HasConstraintName("fk_characters_users_owner_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}
