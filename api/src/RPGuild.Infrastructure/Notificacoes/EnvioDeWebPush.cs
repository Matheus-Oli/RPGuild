using System.Buffers.Text;
using System.Collections.Concurrent;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Lib.Net.Http.WebPush;
using Lib.Net.Http.WebPush.Authentication;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Comum;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Notificacoes;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Notificacoes;

/// <summary>
/// Web Push (RFC 8030, 8291 e 8292). O par de chaves que identifica o RPGuild nos serviços de push sai da Jwt:Key, por
/// HKDF, então não há segredo novo para configurar. Se a Jwt:Key mudar, o site refaz a assinatura de cada aparelho na
/// próxima visita.
/// </summary>
public sealed class EnvioDeWebPush : IEnvioDePush, IDisposable
{
    public const string HttpClientName = "web-push";

    /// <summary>O aparelho desligado recebe ao voltar, se for nesse prazo.</summary>
    private const int ValidadeEmSegundos = 24 * 60 * 60;

    private const int EnviosAoMesmoTempo = 4;

    private readonly IHttpClientFactory _http;
    private readonly ILogger<EnvioDeWebPush> _logger;
    private readonly VapidAuthentication _vapid;

    public EnvioDeWebPush(IHttpClientFactory http, JwtOptions jwt, FrontOptions front, ILogger<EnvioDeWebPush> logger)
    {
        _http = http;
        _logger = logger;
        (ChavePublica, var privada) = ParDeChaves(jwt.Key);
        _vapid = new VapidAuthentication(ChavePublica, privada) { Subject = Contato(front.BaseUrl) };
    }

    public string ChavePublica { get; }

    public void Dispose() => _vapid.Dispose();

    public async Task<IReadOnlyCollection<Guid>> EnviarAsync(
        IReadOnlyCollection<AssinaturaDePush> para, AvisoNoAparelho aviso, CancellationToken cancellationToken)
    {
        // Lido por web/public/sw.js.
        var conteudo = JsonSerializer.Serialize(new { title = aviso.Titulo, body = aviso.Texto, url = aviso.Rota, tag = aviso.Assunto });
        var cliente = new PushServiceClient(_http.CreateClient(HttpClientName)) { AutoRetryAfter = false };
        var mortas = new ConcurrentBag<Guid>();

        await Parallel.ForEachAsync(
            para,
            new ParallelOptions { MaxDegreeOfParallelism = EnviosAoMesmoTempo, CancellationToken = cancellationToken },
            async (assinatura, ct) =>
            {
                try
                {
                    var destino = new PushSubscription { Endpoint = assinatura.Endereco };
                    destino.SetKey(PushEncryptionKeyName.P256DH, assinatura.ChaveP256dh);
                    destino.SetKey(PushEncryptionKeyName.Auth, assinatura.ChaveAuth);
                    var mensagem = new PushMessage(conteudo)
                    {
                        TimeToLive = ValidadeEmSegundos,
                        Topic = aviso.Assunto.ToString("N"),
                        Urgency = PushMessageUrgency.High,
                    };
                    await cliente.RequestPushMessageDeliveryAsync(destino, mensagem, _vapid, VapidAuthenticationScheme.Vapid, ct);
                }
                catch (PushServiceClientException ex) when (ex.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Gone)
                {
                    mortas.Add(assinatura.Id);
                }
                catch (Exception ex) when (!ct.IsCancellationRequested)
                {
                    // Sem o endereço completo (ele identifica o aparelho) nem o texto.
                    _logger.LogWarning(ex, "Falha ao mandar um aviso para {Servico}", new Uri(assinatura.Endereco).Host);
                }
            });

        return mortas;
    }

    // Os serviços de push só aceitam https; em desenvolvimento o site é http.
    private static string Contato(string baseUrl) =>
        baseUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase) ? baseUrl : "https://rpguild.pages.dev";

    private static (string Publica, string Privada) ParDeChaves(string segredo)
    {
        var d = HKDF.DeriveKey(HashAlgorithmName.SHA256, Encoding.UTF8.GetBytes(segredo), 32, info: "rpguild-web-push"u8.ToArray());
        using var chave = ECDsa.Create(new ECParameters { Curve = ECCurve.NamedCurves.nistP256, D = d });
        var q = chave.ExportParameters(includePrivateParameters: false).Q;
        return (Base64Url.EncodeToString([0x04, .. q.X!, .. q.Y!]), Base64Url.EncodeToString(d));
    }
}
