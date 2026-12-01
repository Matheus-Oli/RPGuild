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

        // Guardados como texto: ficha | bandeja, normal | vantagem | desvantagem, publica | oculta_mestre.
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
    }
}
