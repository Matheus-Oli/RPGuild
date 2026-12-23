using System.Buffers.Binary;
using System.Buffers.Text;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using RPGuild.Application.Comum;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Notificacoes;
using RPGuild.Infrastructure.Identity;
using RPGuild.Infrastructure.Notificacoes;

namespace RPGuild.UnitTests.Notificacoes;

public sealed class EnvioDeWebPushTests : IDisposable
{
    private static readonly AvisoNoAparelho Aviso = new("Ana em Mesa", "Olá 🎲", "/mensagens/1", Guid.NewGuid());

    private readonly ServicoDePushFalso _servico = new();
    private readonly ECDiffieHellman _aparelho = ECDiffieHellman.Create(ECCurve.NamedCurves.nistP256);
    private readonly byte[] _auth = RandomNumberGenerator.GetBytes(16);
    private readonly EnvioDeWebPush _envio;

    public EnvioDeWebPushTests()
    {
        var http = Substitute.For<IHttpClientFactory>();
        http.CreateClient(Arg.Any<string>()).Returns(_ => new HttpClient(_servico, disposeHandler: false));
        _envio = new EnvioDeWebPush(
            http,
            new JwtOptions { Key = "chave-de-teste-com-pelo-menos-32-bytes" },
            new FrontOptions { BaseUrl = "https://rpguild.example" },
            NullLogger<EnvioDeWebPush>.Instance);
    }

    public void Dispose()
    {
        _envio.Dispose();
        _aparelho.Dispose();
        _servico.Dispose();
    }

    private static byte[] Ponto(ECDiffieHellmanPublicKey chave)
    {
        var q = chave.ExportParameters().Q;
        return [0x04, .. q.X!, .. q.Y!];
    }

    private AssinaturaDePush Assinatura(string caminho) => AssinaturaDePush.Criar(
        Guid.NewGuid(),
        $"https://fcm.googleapis.com/{caminho}",
        Base64Url.EncodeToString(Ponto(_aparelho.PublicKey)),
        Base64Url.EncodeToString(_auth),
        DateTimeOffset.UtcNow);

    // O que o navegador faz ao receber (RFC 8291 e 8188, um registro só).
    private string Decifrar(byte[] corpo)
    {
        var sal = corpo[..16];
        var tamanhoDaChave = corpo[20];
        var deles = corpo[21..(21 + tamanhoDaChave)];
        var cifrado = corpo[(21 + tamanhoDaChave)..];
        BinaryPrimitives.ReadUInt32BigEndian(corpo.AsSpan(16, 4)).ShouldBeGreaterThanOrEqualTo((uint)cifrado.Length);

        using var outro = ECDiffieHellman.Create(new ECParameters
        {
            Curve = ECCurve.NamedCurves.nistP256,
            Q = new ECPoint { X = deles[1..33], Y = deles[33..65] },
        });
        var segredo = _aparelho.DeriveRawSecretAgreement(outro.PublicKey);
        byte[] info = [.. "WebPush: info\0"u8, .. Ponto(_aparelho.PublicKey), .. deles];
        var ikm = HKDF.DeriveKey(HashAlgorithmName.SHA256, segredo, 32, _auth, info);
        var cek = HKDF.DeriveKey(HashAlgorithmName.SHA256, ikm, 16, sal, "Content-Encoding: aes128gcm\0"u8.ToArray());
        var nonce = HKDF.DeriveKey(HashAlgorithmName.SHA256, ikm, 12, sal, "Content-Encoding: nonce\0"u8.ToArray());
        var texto = new byte[cifrado.Length - 16];
        using var aes = new AesGcm(cek, 16);
        aes.Decrypt(nonce, cifrado.AsSpan(..^16), cifrado.AsSpan(^16..), texto);
        return Encoding.UTF8.GetString(texto).TrimEnd('\0').TrimEnd('\u0002');
    }

    [Fact]
    public async Task Enviar_OAparelhoConsegueLerEOServicoReconheceOSite()
    {
        (await _envio.EnviarAsync([Assinatura("ok")], Aviso, CancellationToken.None)).ShouldBeEmpty();

        var (autorizacao, corpo) = _servico.Recebidos.ShouldHaveSingleItem();
        var dados = JsonDocument.Parse(Decifrar(corpo)).RootElement;
        dados.GetProperty("title").GetString().ShouldBe("Ana em Mesa");
        dados.GetProperty("body").GetString().ShouldBe("Olá 🎲");
        dados.GetProperty("url").GetString().ShouldBe("/mensagens/1");
        dados.GetProperty("tag").GetGuid().ShouldBe(Aviso.Assunto);

        // "vapid t=<jwt>, k=<chave>": a assinatura do JWT confere com a chave pública que o site usa.
        var partes = autorizacao["vapid ".Length..].Split(',', StringSplitOptions.TrimEntries).ToDictionary(p => p[..1], p => p[2..]);
        partes["k"].ShouldBe(_envio.ChavePublica);
        var chave = Base64Url.DecodeFromChars(_envio.ChavePublica);
        using var ecdsa = ECDsa.Create(new ECParameters
        {
            Curve = ECCurve.NamedCurves.nistP256,
            Q = new ECPoint { X = chave[1..33], Y = chave[33..] },
        });
        var corte = partes["t"].LastIndexOf('.');
        ecdsa.VerifyData(
            Encoding.ASCII.GetBytes(partes["t"][..corte]), Base64Url.DecodeFromChars(partes["t"].AsSpan(corte + 1)), HashAlgorithmName.SHA256)
            .ShouldBeTrue();
        Encoding.UTF8.GetString(Base64Url.DecodeFromChars(partes["t"].Split('.')[1])).ShouldContain("https://fcm.googleapis.com");
    }

    [Fact]
    public async Task Enviar_AssinaturaQueAcabou_EDevolvidaEOutraFalhaNao()
    {
        var acabou = Assinatura("gone");
        var mortas = await _envio.EnviarAsync([acabou, Assinatura("erro"), Assinatura("ok")], Aviso, CancellationToken.None);

        mortas.ShouldBe([acabou.Id]);
        _servico.Recebidos.Count.ShouldBe(3);
    }

    [Theory]
    [InlineData("https://fcm.googleapis.com/fcm/send/abc", true)]
    [InlineData("https://web.push.apple.com/abc", true)]
    [InlineData("https://updates.push.services.mozilla.com/wpush/v2/abc", true)]
    [InlineData("http://fcm.googleapis.com/abc", false)]
    [InlineData("https://fcm.googleapis.com:8443/abc", false)]
    [InlineData("https://fcm.googleapis.com.evil.example/abc", false)]
    [InlineData("https://evilpush.apple.com/abc", false)]
    [InlineData("http://169.254.169.254/latest", false)]
    [InlineData("https://localhost/", false)]
    [InlineData(null, false)]
    public void Ligar_SoAceitaOsServicosDosNavegadores(string? endereco, bool aceita)
    {
        var assinatura = Assinatura("ok");
        new LigarPushRequestValidator()
            .Validate(new LigarPushRequest(endereco!, assinatura.ChaveP256dh, assinatura.ChaveAuth))
            .IsValid.ShouldBe(aceita);
    }

    private sealed class ServicoDePushFalso : HttpMessageHandler
    {
        private readonly Lock _trava = new();

        public List<(string Autorizacao, byte[] Corpo)> Recebidos { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var corpo = await request.Content!.ReadAsByteArrayAsync(cancellationToken);
            lock (_trava)
            {
                Recebidos.Add((request.Headers.Authorization!.ToString(), corpo));
            }

            return new HttpResponseMessage(request.RequestUri!.AbsolutePath switch
            {
                "/gone" => HttpStatusCode.Gone,
                "/erro" => HttpStatusCode.InternalServerError,
                _ => HttpStatusCode.Created,
            });
        }
    }
}
