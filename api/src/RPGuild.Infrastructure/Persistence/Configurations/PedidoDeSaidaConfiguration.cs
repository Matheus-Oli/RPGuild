using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Application.SaidaDePlayer;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.SaidaDePlayer;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class PedidoDeSaidaConfiguration : IEntityTypeConfiguration<PedidoDeSaida>
{
    /// <summary>
    /// No máximo um pedido pendente por (campanha, jogador). Aprovados, recusados e cancelados ficam como histórico.
    /// </summary>
    public const string IndicePendente = "ix_campaign_leave_requests_pendente";

    public void Configure(EntityTypeBuilder<PedidoDeSaida> builder)
    {
        builder.ToTable("campaign_leave_requests");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedNever();
        builder.Property(p => p.Mensagem).HasMaxLength(RegrasDeSaida.MensagemTamanhoMaximo);
        builder.Property(p => p.MotivoRecusa).HasMaxLength(RegrasDeSaida.MotivoTamanhoMaximo);

        // Guardado como texto em minúsculas: pendente, aprovada, recusada, cancelada.
        builder.Property(p => p.Status)
            .HasConversion(status => status.Texto(), texto => Enum.Parse<StatusDoPedidoDeSaida>(texto, true))
            .HasMaxLength(10)
            .IsRequired();

        builder.HasIndex(p => new { p.CampaignId, p.UserId })
            .IsUnique()
            .HasFilter("status = 'pendente'")
            .HasDatabaseName(IndicePendente);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(p => p.CampaignId)
            .HasConstraintName("fk_campaign_leave_requests_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Nome fixo: esta configuração pode rodar antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(p => p.UserId)
            .HasConstraintName("fk_campaign_leave_requests_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
