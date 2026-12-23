using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Musicas;

namespace RPGuild.Infrastructure.Persistence.Configurations;

public sealed class MusicaDaCampanhaConfiguration : IEntityTypeConfiguration<MusicaDaCampanha>
{
    public void Configure(EntityTypeBuilder<MusicaDaCampanha> builder)
    {
        builder.ToTable("campaign_music_tracks");

        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).ValueGeneratedNever();
        builder.Property(m => m.Nome).HasColumnName("name").HasMaxLength(MusicaDaCampanha.NomeTamanhoMaximo).IsRequired();
        builder.Property(m => m.Arquivo).HasColumnName("file").HasMaxLength(MusicaDaCampanha.ArquivoTamanhoMaximo);
        builder.Property(m => m.YoutubeId).HasColumnName("youtube_id").HasMaxLength(MusicaDaCampanha.YoutubeIdTamanho);
        builder.Property(m => m.TamanhoBytes).HasColumnName("size_bytes");
        builder.Property(m => m.DuracaoMs).HasColumnName("duration_ms");

        builder.HasIndex(m => m.CampaignId);

        builder.HasOne<Campanha>()
            .WithMany()
            .HasForeignKey(m => m.CampaignId)
            .HasConstraintName("fk_campaign_music_tracks_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class TocadorDaCampanhaConfiguration : IEntityTypeConfiguration<TocadorDaCampanha>
{
    public void Configure(EntityTypeBuilder<TocadorDaCampanha> builder)
    {
        builder.ToTable("campaign_music_player");

        builder.HasKey(t => t.CampaignId);
        builder.Property(t => t.CampaignId).ValueGeneratedNever();
        builder.Property(t => t.MusicaId).HasColumnName("track_id");
        builder.Property(t => t.Tocando).HasColumnName("playing");
        builder.Property(t => t.PosicaoMs).HasColumnName("position_ms");
        builder.Property(t => t.IniciadaEm).HasColumnName("started_at");
        builder.Property(t => t.Repeticao).HasColumnName("repeat").HasMaxLength(3).IsRequired();
        builder.Property(t => t.Transicao).HasColumnName("transition").HasMaxLength(5).IsRequired()
            .HasDefaultValue(TocadorDaCampanha.TransicaoCruzar);
        builder.Property(t => t.TransicaoMs).HasColumnName("transition_ms")
            .HasDefaultValue(TocadorDaCampanha.TransicaoPadraoMs).HasSentinel(-1);
        builder.Property(t => t.PorCima).HasColumnName("layers").HasColumnType("jsonb")
            .HasConversion(
                sons => JsonSerializer.Serialize(sons, JsonSerializerOptions.Default),
                json => JsonSerializer.Deserialize<List<SomPorCima>>(json, JsonSerializerOptions.Default)!,
                new ValueComparer<IReadOnlyList<SomPorCima>>(
                    (a, b) => a != null && b != null && a.SequenceEqual(b),
                    sons => sons.Aggregate(0, (h, som) => HashCode.Combine(h, som.GetHashCode())),
                    sons => sons.ToArray()))
            .HasDefaultValueSql("'[]'::jsonb").IsRequired();
        builder.Property(t => t.Versao).HasColumnName("version");

        builder.HasOne<Campanha>()
            .WithOne()
            .HasForeignKey<TocadorDaCampanha>(t => t.CampaignId)
            .HasConstraintName("fk_campaign_music_player_campaigns_campaign_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<MusicaDaCampanha>()
            .WithMany()
            .HasForeignKey(t => t.MusicaId)
            .HasConstraintName("fk_campaign_music_player_campaign_music_tracks_track_id")
            .OnDelete(DeleteBehavior.SetNull);
    }
}
