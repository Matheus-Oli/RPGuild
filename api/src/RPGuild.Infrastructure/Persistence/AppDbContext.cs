using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using RPGuild.Domain.AvisosGerais;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Clocks;
using RPGuild.Domain.Materiais;
using RPGuild.Domain.MapasMentais;
using RPGuild.Domain.Tecnosferas;
using RPGuild.Domain.Veiculos;
using RPGuild.Domain.Contas;
using RPGuild.Domain.Conteudo;
using RPGuild.Domain.Conversas;
using RPGuild.Domain.Documentos;
using RPGuild.Domain.Fichas;
using RPGuild.Domain.Homebrew;
using RPGuild.Domain.LinksDeConvite;
using RPGuild.Domain.Mapas;
using RPGuild.Domain.Moderacao;
using RPGuild.Domain.Musicas;
using RPGuild.Domain.Notificacoes;
using RPGuild.Domain.Oficina;
using RPGuild.Domain.Rolagens;
using RPGuild.Domain.SaidaDePlayer;
using RPGuild.Domain.Sessoes;
using RPGuild.Domain.Taberna;
using RPGuild.Domain.Tours;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityUserContext<ApplicationUser, Guid>(options), IDataProtectionKeyContext
{
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    public DbSet<Amizade> Amizades => Set<Amizade>();

    public DbSet<Notificacao> Notificacoes => Set<Notificacao>();

    public DbSet<AssinaturaDePush> AssinaturasDePush => Set<AssinaturaDePush>();

    public DbSet<Conversa> Conversas => Set<Conversa>();

    public DbSet<ParticipanteDaConversa> ParticipantesDasConversas => Set<ParticipanteDaConversa>();

    public DbSet<MensagemDaConversa> MensagensDasConversas => Set<MensagemDaConversa>();

    public DbSet<ReacaoDaMensagem> ReacoesDasMensagens => Set<ReacaoDaMensagem>();

    public DbSet<VotoNaEnquete> VotosNasEnquetes => Set<VotoNaEnquete>();

    public DbSet<SistemaDeJogo> SistemasDeJogo => Set<SistemaDeJogo>();

    public DbSet<Campanha> Campanhas => Set<Campanha>();

    public DbSet<MembroDaCampanha> MembrosDeCampanha => Set<MembroDaCampanha>();

    public DbSet<FotoNaCampanha> FotosNasCampanhas => Set<FotoNaCampanha>();

    public DbSet<PosicaoNaGrade> OrdemDasCampanhas => Set<PosicaoNaGrade>();

    public DbSet<ConviteDeCampanha> ConvitesDeCampanha => Set<ConviteDeCampanha>();

    public DbSet<LinkDeConvite> LinksDeConvite => Set<LinkDeConvite>();

    public DbSet<AtividadeDaCampanha> AtividadesDeCampanha => Set<AtividadeDaCampanha>();

    public DbSet<Ficha> Fichas => Set<Ficha>();

    public DbSet<LayoutDaFicha> LayoutsDeFicha => Set<LayoutDaFicha>();

    public DbSet<Sessao> Sessoes => Set<Sessao>();

    public DbSet<ConviteDeSessao> ConvitesDeSessao => Set<ConviteDeSessao>();

    public DbSet<LembreteDeSessao> LembretesDeSessao => Set<LembreteDeSessao>();

    public DbSet<PedidoDeSaida> PedidosDeSaida => Set<PedidoDeSaida>();

    public DbSet<Pasta> Pastas => Set<Pasta>();

    public DbSet<Documento> Documentos => Set<Documento>();

    public DbSet<Rolagem> Rolagens => Set<Rolagem>();

    public DbSet<EstatisticaDeRolagens> EstatisticasDeRolagens => Set<EstatisticaDeRolagens>();

    public DbSet<PedidoDeTeste> PedidosDeTeste => Set<PedidoDeTeste>();

    public DbSet<ChamadoDoPedido> ChamadosDePedido => Set<ChamadoDoPedido>();

    public DbSet<MapaDaCampanha> MapasDeCampanha => Set<MapaDaCampanha>();

    public DbSet<AlfineteNoMapa> AlfinetesNoMapa => Set<AlfineteNoMapa>();

    public DbSet<ClockDaCampanha> ClocksDeCampanha => Set<ClockDaCampanha>();

    public DbSet<MaterialDaCampanha> MateriaisDeCampanha => Set<MaterialDaCampanha>();

    public DbSet<EsferaDoBau> EsferasDoBau => Set<EsferaDoBau>();

    public DbSet<CriacaoDaCampanha> Homebrew => Set<CriacaoDaCampanha>();

    public DbSet<ItemDaOficina> ItensDaOficina => Set<ItemDaOficina>();

    public DbSet<ItemSalvo> ItensSalvos => Set<ItemSalvo>();

    public DbSet<Denuncia> Denuncias => Set<Denuncia>();

    public DbSet<DecisaoDaModeracao> DecisoesDaModeracao => Set<DecisaoDaModeracao>();

    public DbSet<AcaoDoAdministrador> AcoesDosAdministradores => Set<AcaoDoAdministrador>();

    public DbSet<AvisoGeral> AvisosGerais => Set<AvisoGeral>();

    public DbSet<LeituraDoAviso> LeiturasDosAvisos => Set<LeituraDoAviso>();

    public DbSet<MusicaDaCampanha> MusicasDaCampanha => Set<MusicaDaCampanha>();

    public DbSet<TocadorDaCampanha> TocadoresDaCampanha => Set<TocadorDaCampanha>();

    public DbSet<MapaMental> MapasMentais => Set<MapaMental>();

    public DbSet<VersaoDoMapaMental> VersoesDosMapasMentais => Set<VersaoDoMapaMental>();

    public DbSet<ComentarioDoMapaMental> ComentariosDosMapasMentais => Set<ComentarioDoMapaMental>();

    public DbSet<VeiculoDoGrupo> VeiculosDoGrupo => Set<VeiculoDoGrupo>();

    public DbSet<PedidoDeFabricacao> PedidosDeFabricacao => Set<PedidoDeFabricacao>();

    public DbSet<TourVisto> ToursVistos => Set<TourVisto>();

    public DbSet<ConteudoDoSistema> ConteudosDoSistema => Set<ConteudoDoSistema>();

    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Busca sem acento no catálogo do Conteúdo D&D.
        builder.HasPostgresExtension("unaccent");
        builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
