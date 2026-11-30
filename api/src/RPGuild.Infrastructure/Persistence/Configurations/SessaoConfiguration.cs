using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Application.Sessoes;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Sessoes;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class SessaoConfiguration : IEntityTypeConfiguration<Sessao>
{
    public void Configure(EntityTypeBuilder<Sessao> builder)
    {
        builder.ToTable("game_sessions");

        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).ValueGeneratedNever();
        builder.Property(s => s.Titulo).HasMaxLength(RegrasDeSessao.TituloTamanhoMaximo).IsRequired();
        builder.Property(s => s.Descricao).HasMaxLength(RegrasDeSessao.DescricaoTamanhoMaximo);
        builder.Property(s => s.Resumo).HasMaxLength(RegrasDeSessao.ResumoTamanhoMaximo);

        // Guardado como texto em minúsculas: agendada, cancelada.
        builder.Property(s => s.Status)
            .HasConversion(status => status.ToString().ToLowerInvariant(), texto => Enum.Parse<StatusDaSessao>(texto, true))
            .HasMaxLength(10)
            .IsRequired();

        // As listas da campanha (próximas e passadas).
        builder.HasIndex(s => new { s.CampaignId, s.Inicio });

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(s => s.CampaignId)
            .HasConstraintName("fk_game_sessions_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ConviteDeSessaoConfiguration : IEntityTypeConfiguration<ConviteDeSessao>
{
    /// <summary>
    /// Nome da PK (session_id, user_id), dado pela convenção snake_case. O mesmo convidado entrando duas vezes ao mesmo
    /// tempo bate nela.
    /// </summary>
    public const string ChavePrimaria = "pk_session_invites";

    public void Configure(EntityTypeBuilder<ConviteDeSessao> builder)
    {
        builder.ToTable("session_invites");

        builder.HasKey(c => new { c.SessionId, c.UserId });

        // Guardado como pendente, vou, nao_vou ou talvez.
        builder.Property(c => c.Status)
            .HasConversion(status => status.Texto(), texto => TextoDaResposta.Ler(texto))
            .HasMaxLength(10)
            .IsRequired();
        builder.Property(c => c.Motivo).HasMaxLength(RegrasDeSessao.MotivoTamanhoMaximo);

        // A agenda do usuário.
        builder.HasIndex(c => c.UserId);

        builder.HasOne<Sessao>()
            .WithMany()
            .HasForeignKey(c => c.SessionId)
            .HasConstraintName("fk_session_invites_game_sessions_session_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Restrict: o convite só some pela saída de player (TODO(saida-de-player)), nunca em cascata.
        // Nome fixo: esta configuração roda antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(c => c.UserId)
            .HasConstraintName("fk_session_invites_users_user_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}
