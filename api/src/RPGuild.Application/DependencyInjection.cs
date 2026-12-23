using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Clocks;
using RPGuild.Application.Materiais;
using RPGuild.Application.ItensDaCampanha;
using RPGuild.Application.MapasMentais;
using RPGuild.Application.Tecnosferas;
using RPGuild.Application.Veiculos;
using RPGuild.Application.Contas;
using RPGuild.Application.Conteudo;
using RPGuild.Application.Conversas;
using RPGuild.Application.Documentos;
using RPGuild.Application.Fichas;
using RPGuild.Application.LinksDeConvite;
using RPGuild.Application.Mapas;
using RPGuild.Application.Musicas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Rolagens;
using RPGuild.Application.SaidaDePlayer;
using RPGuild.Application.Sessoes;
using RPGuild.Application.Taberna;
using RPGuild.Application.Tours;
using RPGuild.Application.Uploads;

namespace RPGuild.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<GoogleAuthService>();
        services.AddScoped<IPerfilService, PerfilService>();
        services.AddScoped<ExclusaoDeContaService>();
        services.AddScoped<UploadService>();
        services.AddScoped<AmizadeService>();
        services.AddScoped<PerfilDeUsuarioService>();
        services.AddScoped<SistemasService>();
        services.AddScoped<GradeDeCampanhas>();
        services.AddScoped<AcessoACampanha>();
        services.AddScoped<EventosDaCampanha>();
        services.AddScoped<ConviteService>();
        services.AddScoped<IConvitesEntreAmigos>(sp => sp.GetRequiredService<ConviteService>());
        services.AddScoped<LinkDeConviteService>();
        services.AddScoped<CampanhaService>();
        services.AddScoped<EventosDaFicha>();
        services.AddScoped<FichaService>();
        services.AddScoped<LayoutDaFichaService>();
        services.AddScoped<AtividadesDaCampanha>();
        services.AddScoped<EventosDaSessao>();
        services.AddScoped<LembretesDaSessao>();
        services.AddScoped<LembreteDeSessaoJob>();
        services.AddScoped<SessaoService>();
        services.AddScoped<EventosDaSaida>();
        services.AddScoped<SaidaDePlayerService>();
        services.AddScoped<ImagensDosDocumentos>();
        services.AddScoped<EventosDosDocumentos>();
        services.AddScoped<PastaService>();
        services.AddScoped<DocumentoService>();
        services.AddScoped<ArvoreDeDocumentos>();
        services.AddSingleton<IDados, DadosDoServidor>();
        services.AddScoped<RespostasDasRolagens>();
        services.AddScoped<EventosDasRolagens>();
        services.AddScoped<EventosDaBandeja>();
        services.AddScoped<RolagemService>();
        services.AddScoped<PedidoDeTesteService>();
        services.AddScoped<BandejaService>();
        services.AddScoped<IBandejaDaCampanha>(sp => sp.GetRequiredService<BandejaService>());
        services.AddScoped<LimpezaDeRolagens>();
        services.AddScoped<RefreshTokenService>();
        services.AddScoped<EnvioDeEmail>();
        services.AddScoped<INotificador, Notificador>();
        services.AddScoped<EventosDoSininho>();
        services.AddScoped<NotificacoesService>();
        services.AddScoped<LimpezaDeNotificacoes>();
        services.AddScoped<EventosDasConversas>();
        services.AddScoped<ConversaService>();
        services.AddScoped<AvisosDeMensagem>();
        services.AddScoped<PushService>();
        services.AddScoped<FotosDasConversas>();
        services.AddScoped<LimpezaDeMensagens>();
        services.AddScoped<TourService>();
        services.AddScoped<MapaService>();
        services.AddScoped<EventosDosClocks>();
        services.AddScoped<ClockService>();
        services.AddScoped<EventosDeMateriais>();
        services.AddScoped<MateriaisService>();
        services.AddScoped<EventosDeTecnosferas>();
        services.AddScoped<BauService>();
        services.AddScoped<EventosDosItensDaCampanha>();
        services.AddScoped<ItensDaCampanhaService>();
        services.AddScoped<EventosDasMusicas>();
        services.AddScoped<MusicaService>();
        services.AddScoped<EventosDosMapasMentais>();
        services.AddScoped<ImagensDosMapasMentais>();
        services.AddScoped<MapaMentalService>();
        services.AddScoped<EventosDeVeiculos>();
        services.AddScoped<VeiculoService>();
        services.AddScoped<FabricacaoService>();
        services.AddScoped<CargaDoSeed>();
        services.AddSingleton<VersoesDoCatalogo>();
        services.AddScoped<CatalogoService>();

        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly);

        return services;
    }
}
