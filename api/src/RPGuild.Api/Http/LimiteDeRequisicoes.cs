using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.JsonWebTokens;

namespace RPGuild.Api.Http;

/// <summary>
/// O limite de requisições contra abuso: um geral, por usuário (sem login, por IP), e os das rotas que custam caro.
/// Acima dele, 429 com o Retry-After. A contagem fica na memória da API (é uma só) e zera quando ela reinicia.
/// </summary>
public static class LimiteDeRequisicoes
{
    /// <summary>
    /// Rotas que conferem senha ou token: o hash da senha pesa na CPU, e o bloqueio da conta não pega quem troca de conta.
    /// </summary>
    public const string Senha = "senha";

    /// <summary>
    /// Rotas que mandam e-mail: a cota do Gmail é de cerca de 500 por dia para o site todo.
    /// </summary>
    public const string Email = "email";

    /// <summary>
    /// Assinatura de upload: a cota do Storage é de 1 GB para o site todo.
    /// </summary>
    public const string Upload = "upload";

    // Uma tela da campanha faz algumas dezenas de pedidos ao abrir, e cada evento em tempo real refaz alguns.
    private const int Rajada = 300;
    private const int PorSegundo = 10;

    // Os Workers da Cloudflare. Um pedido com este IP não trouxe o da pessoa (ex.: a prévia do link de convite), e contar
    // por ele juntaria todo mundo no mesmo limite.
    private static readonly IPNetwork Workers = IPNetwork.Parse("2a06:98c0::/29");

    public static IServiceCollection AddLimiteDeRequisicoes(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = RecusarAsync;
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(Geral);
            options.AddPolicy(Senha, contexto => PorJanela(contexto, 20, TimeSpan.FromMinutes(1)));
            options.AddPolicy(Email, contexto => PorJanela(contexto, 30, TimeSpan.FromHours(1)));
            options.AddPolicy(Upload, contexto => PorJanela(contexto, 200, TimeSpan.FromHours(1)));
        });

    private static RateLimitPartition<string> Geral(HttpContext contexto) =>
        contexto.Request.Path.StartsWithSegments("/health") || QuemPede(contexto) is not { } quem
            ? RateLimitPartition.GetNoLimiter("")
            : RateLimitPartition.GetTokenBucketLimiter(quem, _ => new TokenBucketRateLimiterOptions
            {
                TokenLimit = Rajada,
                TokensPerPeriod = PorSegundo,
                ReplenishmentPeriod = TimeSpan.FromSeconds(1),
            });

    private static RateLimitPartition<string> PorJanela(HttpContext contexto, int pedidos, TimeSpan janela) =>
        QuemPede(contexto) is not { } quem
            ? RateLimitPartition.GetNoLimiter("")
            : RateLimitPartition.GetFixedWindowLimiter(quem, _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = pedidos,
                Window = janela,
            });

    /// <summary>
    /// O usuário do access token; sem login, o IP. Null quando não dá para saber.
    /// </summary>
    private static string? QuemPede(HttpContext contexto)
    {
        if (contexto.User.FindFirstValue(JwtRegisteredClaimNames.Sub) is { } usuario)
        {
            return usuario;
        }

        if (contexto.Connection.RemoteIpAddress is not { } ip || Workers.Contains(ip))
        {
            return null;
        }

        if (ip.IsIPv4MappedToIPv6)
        {
            ip = ip.MapToIPv4();
        }

        // No IPv6 cada casa recebe um /64 inteiro: contar endereço por endereço não limitaria nada.
        return ip.AddressFamily == AddressFamily.InterNetworkV6
            ? Convert.ToHexString(ip.GetAddressBytes(), 0, 8)
            : ip.ToString();
    }

    private static async ValueTask RecusarAsync(OnRejectedContext recusa, CancellationToken cancellationToken)
    {
        var contexto = recusa.HttpContext;
        var espera = recusa.Lease.TryGetMetadata(MetadataName.RetryAfter, out var falta) ? falta : TimeSpan.Zero;
        var segundos = Math.Max(1, (int)Math.Ceiling(espera.TotalSeconds));
        contexto.Response.Headers.RetryAfter = segundos.ToString(CultureInfo.InvariantCulture);

        await contexto.RequestServices.GetRequiredService<IProblemDetailsService>().TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = contexto,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status429TooManyRequests,
                Title = "Muitos pedidos",
                Detail = $"Foram muitos pedidos em pouco tempo. Espere {PorExtenso(segundos)} e tente de novo.",
                Extensions = { [ResultadoHttp.AguardeSegundos] = segundos, ["code"] = "too_many_requests" },
            },
        });
    }

    private static string PorExtenso(int segundos)
    {
        if (segundos <= 60)
        {
            return segundos == 1 ? "1 segundo" : $"{segundos} segundos";
        }

        return $"{(segundos + 59) / 60} minutos";
    }
}
