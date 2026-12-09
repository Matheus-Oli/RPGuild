using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Application.Fichas;
using RPGuild.Application.Rolagens;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Fichas;
using RPGuild.Domain.Rolagens;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class RolagemConfiguration : IEntityTypeConfiguration<Rolagem>
{
    public void Configure(EntityTypeBuilder<Rolagem> builder)
    {
        builder.ToTable("dice_rolls");

        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).ValueGeneratedNever();
        builder.Property(r => r.PersonagemNome).HasMaxLength(RegrasDeFicha.NomeTamanhoMaximo);
        builder.Property(r => r.Descricao).HasMaxLength(RegrasDeRolagem.DescricaoTamanhoMaximo);
        builder.Property(r => r.Formula).HasMaxLength(FormulaDeDados.TamanhoMaximo).IsRequired();
        // A vantagem troca "1d20" ou "d20" por "2d20kh1": a final pode passar um pouco da enviada.
        builder.Property(r => r.FormulaFinal).HasMaxLength(FormulaDeDados.TamanhoMaximo + 10).IsRequired();
        builder.Property(r => r.Teste).HasColumnType("jsonb");
        builder.Property(r => r.Resultados).HasColumnType("jsonb").IsRequired();

        builder.Ignore(r => r.Revelada);

        // Guardados como texto: character | tray, normal | advantage | disadvantage, public | gm_hidden | hidden | gm_blind.
        builder.Property(r => r.Origem)
            .HasConversion(o => o.Texto(), texto => RegrasDeRolagem.Origem(texto)!.Value)
            .HasMaxLength(10)
            .IsRequired();
        builder.Property(r => r.Modo)
            .HasConversion(m => m.Texto(), texto => RegrasDeRolagem.Modo(texto)!.Value)
            .HasMaxLength(12)
            .IsRequired();
        builder.Property(r => r.Visibilidade)
            .HasConversion(v => v.Texto(), texto => RegrasDeRolagem.Visibilidade(texto)!.Value)
            .HasMaxLength(15)
            .IsRequired();

        // Feed e painel da campanha, histórico da ficha e a limpeza de 7 dias.
        builder.HasIndex(r => new { r.CampaignId, r.CreatedAt }).IsDescending(false, true);
        builder.HasIndex(r => new { r.CharacterId, r.CreatedAt }).IsDescending(false, true);
        builder.HasIndex(r => r.CreatedAt);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(r => r.CampaignId)
            .HasConstraintName("fk_dice_rolls_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Nome fixo: esta configuração pode rodar antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(r => r.UserId)
            .HasConstraintName("fk_dice_rolls_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Excluir a ficha mantém as rolagens, com o nome de quando rolou.
        builder.HasOne<Ficha>()
            .WithMany()
            .HasForeignKey(r => r.CharacterId)
            .HasConstraintName("fk_dice_rolls_characters_character_id")
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne<PedidoDeTeste>()
            .WithMany()
            .HasForeignKey(r => r.PedidoId)
            .HasConstraintName("fk_dice_rolls_roll_requests_pedido_id")
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public sealed class PedidoDeTesteConfiguration : IEntityTypeConfiguration<PedidoDeTeste>
{
    /// <summary>
    /// No máximo um pedido aberto por campanha.
    /// </summary>
    public const string IndiceAberto = "ix_roll_requests_aberto";

    public void Configure(EntityTypeBuilder<PedidoDeTeste> builder)
    {
        builder.ToTable("roll_requests");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedNever();
        builder.Property(p => p.Teste).HasColumnType("jsonb").IsRequired();
        builder.Ignore(p => p.Aberto);

        // Guardado como texto: open | closed.
        builder.Property(p => p.Status)
            .HasConversion(s => s.Texto(), texto => RegrasDaBandeja.Status(texto)!.Value)
            .HasMaxLength(10)
            .IsRequired();

        builder.HasIndex(p => p.CampaignId)
            .IsUnique()
            .HasFilter("status = 'open'")
            .HasDatabaseName(IndiceAberto);

        // A limpeza de 7 dias.
        builder.HasIndex(p => p.CreatedAt);

        builder.HasMany(p => p.Chamados)
            .WithOne()
            .HasForeignKey(c => c.RequestId)
            .HasConstraintName("fk_roll_request_targets_roll_requests_request_id")
            .OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(p => p.Chamados).HasField("chamados");

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(p => p.CampaignId)
            .HasConstraintName("fk_roll_requests_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        // Nome fixo: esta configuração pode rodar antes da que renomeia a tabela de usuários para "users".
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(p => p.CriadoPor)
            .HasConstraintName("fk_roll_requests_users_criado_por")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ChamadoDoPedidoConfiguration : IEntityTypeConfiguration<ChamadoDoPedido>
{
    public void Configure(EntityTypeBuilder<ChamadoDoPedido> builder)
    {
        builder.ToTable("roll_request_targets");

        builder.HasKey(c => new { c.RequestId, c.UserId });
        builder.Ignore(c => c.Rolou);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(c => c.UserId)
            .HasConstraintName("fk_roll_request_targets_users_user_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Rolagem>()
            .WithMany()
            .HasForeignKey(c => c.RollId)
            .HasConstraintName("fk_roll_request_targets_dice_rolls_roll_id")
            .OnDelete(DeleteBehavior.SetNull);
    }
}
