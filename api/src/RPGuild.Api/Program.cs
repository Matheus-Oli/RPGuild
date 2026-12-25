using Hangfire;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.OpenApi;
using RPGuild.Api.Configuracao;
using RPGuild.Api.Http;
using RPGuild.Api.TempoReal;
using RPGuild.Application;
using RPGuild.Application.AvisosGerais;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Clocks;
using RPGuild.Application.Materiais;
using RPGuild.Application.MapasMentais;
using RPGuild.Application.Tecnosferas;
using RPGuild.Application.Veiculos;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Conteudo;
using RPGuild.Application.Documentos;
using RPGuild.Application.Fichas;
using RPGuild.Application.Musicas;
using RPGuild.Application.Conversas;
using RPGuild.Application.Homebrew;
using RPGuild.Application.Notificacoes;
using RPGuild.Application.Rolagens;
using RPGuild.Application.SaidaDePlayer;
using RPGuild.Application.Sessoes;
using RPGuild.Application.Voz;
using RPGuild.Infrastructure;
using RPGuild.Infrastructure.Conteudo;
using RPGuild.Infrastructure.Conversas;
using RPGuild.Infrastructure.Moderacao;
using RPGuild.Infrastructure.Notificacoes;
using RPGuild.Infrastructure.Persistence;

const string FrontCorsPolicy = "Front";

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsDevelopment())
{
    // Credenciais de dev (ex.: Email__Senha) no .env da raiz do monorepo, fora do Git. Em produção vêm do ambiente.
    builder.Configuration.AdicionarDotEnv();
}

// O log de início e fim de requisição imprime a URL com a query, e nos hubs a query leva o access token.
// Não dá para mascarar só esse trecho, então ele fica travado em Warning aqui, mesmo que a configuração suba
// "Microsoft.AspNetCore" para Information.
builder.Logging.AddFilter("Microsoft.AspNetCore.Hosting.Diagnostics", LogLevel.Warning);

builder.Services.AddControllers(options =>
{
    // Obrigatoriedade dos campos fica a cargo do FluentValidation, não do nullable do C#.
    options.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true;
    options.Filters.Add<ValidacaoFilter>();
    options.ModelMetadataDetailsProviders.Add(new NomesDoContratoNaQuery());
})
    // O contrato em inglês (docs/glossario-api.md): as propriedades C# continuam em português. O Swagger lê daqui também.
    .AddJsonOptions(options => options.JsonSerializerOptions.PropertyNamingPolicy = GlossarioDoContrato.Instancia);
// O 400 automático de model binding também sai com as chaves em camelCase, como o do ValidacaoFilter.
builder.Services.PostConfigure<ApiBehaviorOptions>(options =>
{
    var padrao = options.InvalidModelStateResponseFactory;
    options.InvalidModelStateResponseFactory = context => ChavesDeValidacao.EmCamelCase(padrao(context));
});
builder.Services.AddProblemDetails();
builder.Services.AddSingleton<ConexoesDasPessoas>();
builder.Services.AddSignalR(options => options.AddFilter<ConexoesDasPessoas>())
    .AddJsonProtocol(options => options.PayloadSerializerOptions.PropertyNamingPolicy = GlossarioDoContrato.Instancia);
builder.Services.AddSingleton<IUserIdProvider, UsuarioPeloSub>();
builder.Services.AddSingleton<INotificacoesTempoReal, HubNotificacoesTempoReal>();
builder.Services.AddSingleton<IContaTempoReal, HubContaTempoReal>();
builder.Services.AddSingleton<IAvisosGeraisTempoReal, HubAvisosGeraisTempoReal>();
builder.Services.AddSingleton<IConversasTempoReal, HubConversasTempoReal>();
builder.Services.AddSingleton<IVozTempoReal, HubVozTempoReal>();
builder.Services.AddSingleton<QuedasDaChamada>();
builder.Services.AddSingleton<ICampanhaTempoReal, HubCampanhaTempoReal>();
builder.Services.AddSingleton<IFichaTempoReal, HubFichaTempoReal>();
builder.Services.AddSingleton<IDocumentoTempoReal, HubDocumentoTempoReal>();
builder.Services.AddSingleton<IRolagemTempoReal, HubRolagemTempoReal>();
builder.Services.AddSingleton<IBandejaTempoReal, HubBandejaTempoReal>();
builder.Services.AddSingleton<ISessaoTempoReal, HubSessaoTempoReal>();
builder.Services.AddSingleton<IClockTempoReal, HubClockTempoReal>();
builder.Services.AddSingleton<IMateriaisTempoReal, HubMateriaisTempoReal>();
builder.Services.AddSingleton<ITecnosferasTempoReal, HubTecnosferasTempoReal>();
builder.Services.AddSingleton<IVeiculosTempoReal, HubVeiculosTempoReal>();
builder.Services.AddSingleton<IHomebrewTempoReal, HubHomebrewTempoReal>();
builder.Services.AddSingleton<IMusicaTempoReal, HubMusicaTempoReal>();
builder.Services.AddSingleton<IMapasMentaisTempoReal, HubMapasMentaisTempoReal>();
builder.Services.AddSingleton<ConexoesNaCampanha>();
builder.Services.AddSingleton<PresencaNosMapasMentais>();
builder.Services.AddSingleton<IPresencaNaCampanha>(sp => sp.GetRequiredService<ConexoesNaCampanha>());
builder.Services.AddSingleton<IPresencaNaBandeja>(sp => sp.GetRequiredService<ConexoesNaCampanha>());
builder.Services.AddSingleton<ISaidaTempoReal, HubSaidaTempoReal>();
builder.Services.AddScoped<IAuthorizationHandler, SoAdministradorHandler>();
builder.Services.AddAuthorizationBuilder()
    .AddPolicy(SoAdministrador.Politica, politica => politica.RequireAuthenticatedUser().AddRequirements(new SoAdministrador()));
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddConteudoDnd(builder.Configuration, builder.Environment.IsEnvironment("Testing"));

// Fila de e-mail e jobs. Desligado no ambiente Testing (os testes usam uma fila falsa), salvo "Hangfire:Habilitado".
var hangfireHabilitado = FilaHangfire.EstaHabilitado(builder.Configuration, builder.Environment.IsEnvironment("Testing"));
if (hangfireHabilitado)
{
    builder.Services.AddFilaHangfire(builder.Configuration);
}

// Nos testes a fila só acumula: eles chamam o AvisosDeMensagem direto, sem esperar.
if (!builder.Environment.IsEnvironment("Testing"))
{
    builder.Services.AddHostedService(sp => sp.GetRequiredService<FilaDeAvisosDeMensagem>());
    builder.Services.AddHostedService<AtualizacaoDosBloqueios>();
}

// Em produção o front (Cloudflare Pages) repassa /api e /hubs para cá e fica no mesmo endereço: não há CORS.
// Só em desenvolvimento o front (localhost:5173) chama a API direto, em outra origem.
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddCors(options => options.AddPolicy(FrontCorsPolicy, policy => policy
        .WithOrigins(builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [])
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials()));
}

// Atrás do Caddy (e do proxy do Pages): o IP e o esquema reais chegam em X-Forwarded-For e X-Forwarded-Proto.
// A API não expõe porta ao host (só o Caddy fala com ela, pela rede do Compose), então esse proxy é confiável.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

// Desligado só nos testes, que criam centenas de contas do mesmo IP.
var limitarRequisicoes = builder.Configuration.GetValue("LimiteDeRequisicoes:Habilitado", true);
if (limitarRequisicoes)
{
    builder.Services.AddLimiteDeRequisicoes();
}

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "Access token do POST /api/auth/login.",
    });
    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", document)] = [],
    });
});

var app = builder.Build();

// Migrations na subida (Database__MigrateOnStartup=true em produção). Antes do Hangfire server, que sobe no Run.
if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    using var escopo = app.Services.CreateScope();
    await escopo.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

// Seed do Conteúdo D&D (api/seed/dnd), depois das migrations. Não derruba a API: erro de validação ou de banco fica no log.
if (app.Services.GetRequiredService<ConteudoDndOptions>().Carregar)
{
    using var escopo = app.Services.CreateScope();
    await escopo.ServiceProvider.GetRequiredService<CargaDoSeed>().ExecutarAsync(CancellationToken.None);
}

app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Em produção o HTTPS termina no Caddy; a API só fala HTTP dentro da rede do Compose.
if (app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
    app.UseCors(FrontCorsPolicy);
}

app.UseAuthentication();
// Depois da autenticação, para contar por usuário; antes da autorização, para o 401 em massa contar também.
if (limitarRequisicoes)
{
    app.UseRateLimiter();
}

app.UseAuthorization();

app.MapControllers();
app.MapHub<NotificationHub>(NotificationHub.Rota);
app.MapHub<CampaignHub>(CampaignHub.Rota);
app.MapHealthChecks("/health");

if (hangfireHabilitado)
{
    var jobsRecorrentes = app.Services.GetRequiredService<IRecurringJobManager>();
    jobsRecorrentes.AddOrUpdate<LimpezaDeNotificacoes>(
        LimpezaDeNotificacoes.IdDoJob, job => job.ExecutarAsync(CancellationToken.None), Cron.Daily());
    jobsRecorrentes.AddOrUpdate<LimpezaDeMensagens>(
        LimpezaDeMensagens.IdDoJob, job => job.ExecutarAsync(CancellationToken.None), Cron.Daily());
    jobsRecorrentes.AddOrUpdate<LimpezaDeCampanhasCanceladas>(
        LimpezaDeCampanhasCanceladas.IdDoJob, job => job.ExecutarAsync(CancellationToken.None), Cron.Daily());
    jobsRecorrentes.AddOrUpdate<PublicacaoDeAvisos>(
        PublicacaoDeAvisos.IdDoJob, job => job.ExecutarAsync(CancellationToken.None), Cron.Minutely());
    jobsRecorrentes.AddOrUpdate<LimpezaDeRolagens>(
        LimpezaDeRolagens.IdDoJob,
        job => job.ExecutarAsync(CancellationToken.None),
        Cron.Daily(LimpezaDeRolagens.Hora),
        new RecurringJobOptions { TimeZone = app.Services.GetRequiredService<AgendaOptions>().Fuso() });

    // Painel do Hangfire só em Development (e, pelo padrão do Hangfire, só para requisições locais).
    if (app.Environment.IsDevelopment())
    {
        app.MapHangfireDashboard("/hangfire");
    }
}

app.Run();

public partial class Program;
