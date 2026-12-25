using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Application.Contas;
using RPGuild.Application.Moderacao;
using RPGuild.Domain.Contas;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class ApplicationUserConfiguration : IEntityTypeConfiguration<ApplicationUser>
{
    public void Configure(EntityTypeBuilder<ApplicationUser> builder)
    {
        builder.ToTable("users");

        builder.Property(u => u.Nome).HasMaxLength(RegrasDeConta.NomeTamanhoMaximo).IsRequired();
        builder.Property(u => u.Nick).HasMaxLength(Nick.TamanhoMaximo).IsRequired();
        builder.Property(u => u.NickNormalizado).HasMaxLength(Nick.TamanhoMaximo).IsRequired();
        builder.Property(u => u.AvatarPath).HasMaxLength(RegrasDeConta.AvatarPathTamanhoMaximo);
        builder.Property(u => u.CorDoDado).HasMaxLength(RegrasDePreferencias.CorDoDadoTamanhoMaximo);
        builder.Property(u => u.CorDaBandeja).HasMaxLength(RegrasDePreferencias.CorDaBandejaTamanhoMaximo);
        builder.Property(u => u.DadoPersonalizado).HasMaxLength(RegrasDePreferencias.CorDoDadoTamanhoMaximo);
        builder.Property(u => u.DadosSalvos).HasDefaultValueSql("'{}'");
        builder.Property(u => u.Bio).HasMaxLength(RegrasDePerfil.BioTamanhoMaximo);
        builder.Property(u => u.CostumaJogarComo).HasMaxLength(RegrasDePerfil.PapelTamanhoMaximo);
        builder.Property(u => u.SistemasFavoritos).HasDefaultValueSql("'{}'");
        builder.Property(u => u.EmailPendente).HasMaxLength(RegrasDeConta.EmailTamanhoMaximo);
        builder.Property(u => u.GoogleSubject).HasMaxLength(RegrasDeConta.GoogleSubjectTamanhoMaximo);
        builder.Property(u => u.EhAdministrador).HasColumnName("is_admin").HasDefaultValue(false);

        builder.Property(u => u.BloqueadaEm).HasColumnName("blocked_at");
        builder.Property(u => u.BloqueadaAte).HasColumnName("blocked_until");
        builder.Property(u => u.MotivoDoBloqueio).HasColumnName("blocked_reason").HasMaxLength(RegrasDasContas.MotivoTamanhoMaximo);

        builder.HasIndex(u => u.NickNormalizado).IsUnique();
        // Vários null não conflitam no Postgres: só as contas ligadas ao Google entram na unicidade.
        builder.HasIndex(u => u.GoogleSubject).IsUnique();

        // O Identity nomeia esses índices em PascalCase; aqui ficam no mesmo padrão dos outros.
        builder.HasIndex(u => u.NormalizedEmail).HasDatabaseName("ix_users_normalized_email");
        builder.HasIndex(u => u.NormalizedUserName).HasDatabaseName("ix_users_normalized_user_name");
    }
}

public sealed class UserClaimConfiguration : IEntityTypeConfiguration<IdentityUserClaim<Guid>>
{
    public void Configure(EntityTypeBuilder<IdentityUserClaim<Guid>> builder) => builder.ToTable("user_claims");
}

public sealed class UserLoginConfiguration : IEntityTypeConfiguration<IdentityUserLogin<Guid>>
{
    public void Configure(EntityTypeBuilder<IdentityUserLogin<Guid>> builder) => builder.ToTable("user_logins");
}

public sealed class UserTokenConfiguration : IEntityTypeConfiguration<IdentityUserToken<Guid>>
{
    public void Configure(EntityTypeBuilder<IdentityUserToken<Guid>> builder) => builder.ToTable("user_tokens");
}
