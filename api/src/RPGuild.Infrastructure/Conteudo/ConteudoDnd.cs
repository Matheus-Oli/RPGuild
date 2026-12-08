using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RPGuild.Application.Conteudo;

namespace RPGuild.Infrastructure.Conteudo;

public static class ConteudoDnd
{
    /// <summary>
    /// Configuração e peças da carga do seed do Conteúdo D&amp;D. Quem decide se a carga roda é <see cref="ConteudoDndOptions.Carregar"/>.
    /// </summary>
    public static IServiceCollection AddConteudoDnd(this IServiceCollection services, IConfiguration configuration, bool ambienteDeTestes)
    {
        services.AddSingleton(ConteudoDndOptions.Ler(configuration, ambienteDeTestes));
        services.AddSingleton<IArquivosDoSeed, ArquivosDoSeed>();
        services.AddScoped<IConteudoDoSistemaRepository, ConteudoDoSistemaRepository>();
        services.AddScoped<ICatalogoRepository, CatalogoRepository>();

        return services;
    }
}
