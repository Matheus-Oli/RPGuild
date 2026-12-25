using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using RPGuild.Application.AvisosGerais;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Clocks;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Conversas;
using RPGuild.Application.Documentos;
using RPGuild.Application.Fichas;
using RPGuild.Application.Homebrew;
using RPGuild.Application.LinksDeConvite;
using RPGuild.Application.Mapas;
using RPGuild.Application.MapasMentais;
using RPGuild.Application.Materiais;
using RPGuild.Application.Moderacao;
using RPGuild.Application.Musicas;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Oficina;
using RPGuild.Application.Rolagens;
using RPGuild.Application.SaidaDePlayer;
using RPGuild.Application.Sessoes;
using RPGuild.Application.Taberna;
using RPGuild.Application.Tecnosferas;
using RPGuild.Application.Tours;
using RPGuild.Application.Uploads;
using RPGuild.Application.Veiculos;
using RPGuild.Application.VisaoGeral;
using RPGuild.Application.Voz;
using RPGuild.Infrastructure.AvisosGerais;
using RPGuild.Infrastructure.Campanhas;
using RPGuild.Infrastructure.Clocks;
using RPGuild.Infrastructure.Comum;
using RPGuild.Infrastructure.Contas;
using RPGuild.Infrastructure.Conversas;
using RPGuild.Infrastructure.Documentos;
using RPGuild.Infrastructure.Fichas;
using RPGuild.Infrastructure.Homebrew;
using RPGuild.Infrastructure.Identity;
using RPGuild.Infrastructure.LinksDeConvite;
using RPGuild.Infrastructure.Mapas;
using RPGuild.Infrastructure.MapasMentais;
using RPGuild.Infrastructure.Materiais;
using RPGuild.Infrastructure.Moderacao;
using RPGuild.Infrastructure.Musicas;
using RPGuild.Infrastructure.Notificacoes;
using RPGuild.Infrastructure.Oficina;
using RPGuild.Infrastructure.Persistence;
using RPGuild.Infrastructure.Rolagens;
using RPGuild.Infrastructure.SaidaDePlayer;
using RPGuild.Infrastructure.Sessoes;
using RPGuild.Infrastructure.Taberna;
using RPGuild.Infrastructure.Tecnosferas;
using RPGuild.Infrastructure.Tours;
using RPGuild.Infrastructure.Uploads;
using RPGuild.Infrastructure.Veiculos;
using RPGuild.Infrastructure.VisaoGeral;

namespace RPGuild.Infrastructure;

public static class DependencyInjection
{
    public const string DatabaseHealthCheck = "database";

    /// <summary>
    /// Os hubs do SignalR aceitam o access token na query "access_token"; o resto da API, só no header.
    /// </summary>
    public const string CaminhoDosHubs = "/hubs";

    private const string TokenNaQuery = "access_token";

    // O /health precisa responder rápido mesmo com o banco fora; a conexão da aplicação segue com o timeout padrão.
    private static readonly TimeSpan DatabaseHealthCheckTimeout = TimeSpan.FromMilliseconds(1500);

    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Default");
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "A connection string 'ConnectionStrings:Default' não foi configurada. " +
                "Em desenvolvimento ela fica no appsettings.Development.json; em produção, na variável de ambiente ConnectionStrings__Default.");
        }

        // Agora na precisão do Postgres: o instante devolvido por quem grava é o mesmo que uma leitura devolve depois.
        services.TryAddSingleton<TimeProvider>(new RelogioEmMicrossegundos(TimeProvider.System));

        services.AddDbContext<AppDbContext>(options => AppDbContextOptions.Configure(options, connectionString));

        // Chaves no banco: os tokens (ex.: redefinição de senha) continuam válidos entre reinícios e deploys.
        services.AddDataProtection()
            .PersistKeysToDbContext<AppDbContext>()
            .SetApplicationName("RPGuild");

        services.AddIdentityCore<ApplicationUser>(options =>
            {
                options.User.RequireUniqueEmail = true;
                // UserName = e-mail; o formato já é validado no request.
                options.User.AllowedUserNameCharacters = string.Empty;

                options.Password.RequiredLength = RegrasDeConta.SenhaTamanhoMinimo;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireNonAlphanumeric = false;

                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
                options.Lockout.AllowedForNewUsers = true;
            })
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders();

        services.Configure<DataProtectionTokenProviderOptions>(options =>
            options.TokenLifespan = RegrasDeConta.ValidadeDoTokenDeRedefinicao);

        services.AddScoped<ITransacao, TransacaoDoBanco>();
        services.AddScoped<IIdentityService, IdentityService>();
        services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
        services.AddScoped<IAmizadeRepository, AmizadeRepository>();
        services.AddScoped<IConversaRepository, ConversaRepository>();
        services.AddScoped<ICartoesRepository, CartoesRepository>();
        services.AddScoped<INotificacaoRepository, NotificacaoRepository>();
        services.AddScoped<IAssinaturaDePushRepository, AssinaturaDePushRepository>();
        services.AddSingleton<IEnvioDePush, EnvioDeWebPush>();
        services.AddHttpClient(EnvioDeWebPush.HttpClientName, http => http.Timeout = TimeSpan.FromSeconds(10))
            // Sem redirecionamento: o endereço foi conferido, o destino de um redirecionamento não.
            .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false })
            // O endereço do aparelho não vai para o log.
            .RemoveAllLoggers();
        services.AddSingleton<FilaDeAvisosDeMensagem>();
        services.AddSingleton<IFilaDeAvisosDeMensagem>(sp => sp.GetRequiredService<FilaDeAvisosDeMensagem>());
        services.AddSingleton<IFilaDeAvisosDaChamada>(sp => sp.GetRequiredService<FilaDeAvisosDeMensagem>());
        services.AddSingleton(new TurnOptions(configuration["Turn:Host"], configuration["Turn:Secret"]));
        services.AddScoped<ISistemasRepository, SistemasRepository>();
        services.AddScoped<ICampanhaRepository, CampanhaRepository>();
        services.AddScoped<ICampanhasCanceladasRepository, CampanhaRepository>();
        services.AddScoped<ICampanhasEmComum, CampanhaRepository>();
        services.AddScoped<IGradeDeCampanhasRepository, GradeDeCampanhasRepository>();
        services.AddScoped<IConviteRepository, ConviteRepository>();
        services.AddScoped<ILinkDeConviteRepository, LinkDeConviteRepository>();
        services.AddScoped<IFichaRepository, FichaRepository>();
        services.AddScoped<ILayoutDaFichaRepository, LayoutDaFichaRepository>();
        services.AddScoped<ISessaoRepository, SessaoRepository>();
        services.AddScoped<ISessoesDaCampanha, SessaoRepository>();
        services.AddScoped<IAtividadeRepository, AtividadeRepository>();
        services.AddScoped<ILembreteRepository, LembreteRepository>();
        services.AddScoped<ISaidaRepository, SaidaRepository>();
        services.AddScoped<IPedidosDeSaidaDaCampanha, SaidaRepository>();
        services.AddScoped<IDocumentoRepository, DocumentoRepository>();
        services.AddScoped<IDocumentosDaCampanha, DocumentoRepository>();
        services.AddScoped<IRolagemRepository, RolagemRepository>();
        services.AddScoped<IRolagensDaCampanha, RolagemRepository>();
        services.AddScoped<IEstatisticasDeRolagemRepository, EstatisticasDeRolagemRepository>();
        services.AddScoped<ITourRepository, TourRepository>();
        services.AddScoped<IMapaRepository, MapaRepository>();
        services.AddScoped<IMapaDaCampanha, MapaRepository>();
        services.AddScoped<IClockRepository, ClockRepository>();
        services.AddScoped<IMateriaisRepository, MateriaisRepository>();
        services.AddScoped<IBauRepository, BauRepository>();
        services.AddScoped<IHomebrewRepository, HomebrewRepository>();
        services.AddScoped<IOficinaRepository, OficinaRepository>();
        services.AddScoped<IModeracaoRepository, ModeracaoRepository>();
        services.AddScoped<IContasRepository, ContasRepository>();
        services.AddScoped<IDespedidaRepository, DespedidaRepository>();
        services.AddScoped<IAvisoGeralRepository, AvisoGeralRepository>();
        services.AddScoped<IVisaoGeralRepository, VisaoGeralRepository>();
        services.AddScoped<IMedidorDoServidor, MedidorDoServidor>();
        services.AddSingleton(LimitesDeUso.Ler(configuration));
        services.AddSingleton(new ServidorNoAr(TimeProvider.System.GetUtcNow()));
        services.AddSingleton<ErrosRecentes>();
        services.AddSingleton<ILoggerProvider>(sp => sp.GetRequiredService<ErrosRecentes>());
        services.AddScoped<IMapaMentalRepository, MapaMentalRepository>();
        services.AddScoped<IVeiculoRepository, VeiculoRepository>();
        services.AddScoped<IMusicaRepository, MusicaRepository>();
        services.AddSingleton(MusicasOptions.Ler(configuration));
        services.AddSingleton<IArquivosDeMusica, ArquivosDeMusicaNoDisco>();

        var jwt = JwtOptions.Ler(configuration);
        services.AddSingleton(jwt);
        services.AddSingleton<ITokenService, JwtTokenService>();
        services.AddSingleton<ITokenDeCadastroDoGoogle, TokenDeCadastroDoGoogle>();

        // Opcional: sem Google:ClientId, o "Continuar com Google" responde 503 (IValidadorDoGoogle.Habilitado).
        services.AddSingleton(configuration.GetSection(GoogleOptions.Secao).Get<GoogleOptions>() ?? new GoogleOptions());
        services.AddSingleton<IValidadorDoGoogle, ValidadorDoGoogle>();

        services.AddSingleton(LerFrontOptions(configuration));
        services.AddSingleton(LerAgendaOptions(configuration));
        services.AddSingleton(EmailOptions.Ler(configuration));
        services.AddSingleton<IEmailSender, SmtpEmailSender>();

        var supabase = SupabaseOptions.Ler(configuration);
        services.AddSingleton(supabase);
        services.AddHttpClient<IStorageService, SupabaseStorageService>(http => SupabaseStorageService.Configurar(http, supabase))
            // A secret key vai num header: nada de header no log, nem em Trace.
            .RedactLoggedHeaders(_ => true);

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                // Mantém os nomes do JWT (sub, email, nick, name) em vez dos URIs do .NET.
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidIssuer = jwt.Issuer,
                    ValidAudience = jwt.Audience,
                    IssuerSigningKey = JwtTokenService.ChaveDeAssinatura(jwt),
                    ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                    NameClaimType = JwtRegisteredClaimNames.Name,
                    // O padrão aceita 5 min além da validade; o access token já é curto e o refresh cobre a renovação.
                    ClockSkew = TimeSpan.Zero,
                };
                options.Events = new JwtBearerEvents
                {
                    // No navegador, o WebSocket não manda header: nos hubs (e só neles) o token vem na query.
                    OnMessageReceived = context =>
                    {
                        var token = context.Request.Query[TokenNaQuery];
                        if (!string.IsNullOrEmpty(token) && context.HttpContext.Request.Path.StartsWithSegments(CaminhoDosHubs))
                        {
                            context.Token = token;
                        }

                        return Task.CompletedTask;
                    },

                    // O access token de quem foi bloqueado ainda está no prazo. O 401 leva o front à renovação, que explica.
                    OnTokenValidated = context =>
                    {
                        if (Guid.TryParse(context.Principal?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var userId)
                            && context.HttpContext.RequestServices.GetRequiredService<ContasBloqueadas>().Esta(userId))
                        {
                            context.Fail("Conta bloqueada.");
                        }

                        return Task.CompletedTask;
                    },
                };
            });

        services.AddHealthChecks()
            .AddDbContextCheck<AppDbContext>(DatabaseHealthCheck);

        services.Configure<HealthCheckServiceOptions>(options =>
        {
            foreach (var registration in options.Registrations.Where(r => r.Name == DatabaseHealthCheck))
            {
                registration.Timeout = DatabaseHealthCheckTimeout;
            }
        });

        return services;
    }

    private static FrontOptions LerFrontOptions(IConfiguration configuration)
    {
        var options = configuration.GetSection(FrontOptions.Secao).Get<FrontOptions>() ?? new FrontOptions();
        if (!Uri.TryCreate(options.BaseUrl, UriKind.Absolute, out _))
        {
            throw new InvalidOperationException(
                "'Front:BaseUrl' precisa ser uma URL absoluta (ex.: http://localhost:5173). " +
                "Em desenvolvimento ela fica no appsettings.Development.json; em produção, na variável de ambiente Front__BaseUrl.");
        }

        return options;
    }

    private static AgendaOptions LerAgendaOptions(IConfiguration configuration)
    {
        var options = configuration.GetSection(AgendaOptions.Secao).Get<AgendaOptions>() ?? new AgendaOptions();
        try
        {
            options.Fuso();
        }
        catch (Exception ex) when (ex is TimeZoneNotFoundException or InvalidTimeZoneException)
        {
            throw new InvalidOperationException(
                $"'Agenda:FusoHorario' precisa ser um fuso conhecido (ex.: {AgendaOptions.FusoPadrao}); veio \"{options.FusoHorario}\".", ex);
        }

        return options;
    }
}
