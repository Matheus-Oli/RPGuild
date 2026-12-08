using System.Net.Http.Json;
using RPGuild.Application.Contas;

namespace RPGuild.IntegrationTests.Infra;

public sealed record CadastroPendenteResponse(bool PrecisaDeNick, string TokenDeCadastro, string Nome, string Email);

/// <summary>
/// O que o Perfil usa para decidir entre "Definir senha" e "Confirmar com Google".
/// </summary>
public sealed record PerfilDeLoginResponse(string Email, string? AvatarUrl, bool TemSenha, bool TemGoogle);

/// <summary>
/// "Continuar com Google" nos testes, com o <see cref="FakeValidadorDoGoogle"/> da factory no lugar do Google.
/// </summary>
public static class GoogleDeTeste
{
    public const string UrlEntrar = "/api/auth/google";
    public const string UrlCompletar = "/api/auth/google/complete";

    /// <summary>
    /// Uma conta Google nova (subject e e-mail únicos), com o e-mail verificado e o token emitido agora.
    /// </summary>
    public static IdentidadeDoGoogle Conta(string? email = null, DateTimeOffset? emitidoEm = null) => new(
        $"{Random.Shared.NextInt64(100_000_000_000_000_000, long.MaxValue)}",
        email ?? $"g_{Guid.NewGuid():N}"[..14] + "@gmail.test",
        true,
        "Pessoa do Google",
        emitidoEm ?? DateTimeOffset.UtcNow);

    public static async Task<HttpResponseMessage> EntrarComGoogleAsync(this RPGuildApiFactory factory, IdentidadeDoGoogle conta)
    {
        using var cliente = factory.CriarCliente();
        return await cliente.PostAsJsonAsync(UrlEntrar, new { idToken = factory.Google.Emitir(conta) });
    }

    public static async Task<HttpResponseMessage> CompletarAsync(
        this RPGuildApiFactory factory, string tokenDeCadastro, string nick, string nome = "Pessoa do Google")
    {
        using var cliente = factory.CriarCliente();
        return await cliente.PostAsJsonAsync(UrlCompletar, new { tokenDeCadastro, nick, nome });
    }

    /// <summary>
    /// Pede o token de cadastro de uma conta Google sem conta no RPGuild.
    /// </summary>
    public static async Task<CadastroPendenteResponse> PedirCadastroAsync(this RPGuildApiFactory factory, IdentidadeDoGoogle conta)
    {
        var resposta = await factory.EntrarComGoogleAsync(conta);
        resposta.EnsureSuccessStatusCode();
        return (await resposta.Content.ReadFromJsonAsync<CadastroPendenteResponse>())!;
    }

    /// <summary>
    /// Cria uma conta só do Google (sem senha) pelo fluxo inteiro e devolve a sessão aberta.
    /// </summary>
    public static async Task<(UsuarioLogado Logado, IdentidadeDoGoogle Conta)> CriarContaDoGoogleAsync(
        this RPGuildApiFactory factory, IdentidadeDoGoogle? conta = null)
    {
        conta ??= Conta();
        var cadastro = await factory.PedirCadastroAsync(conta);
        var nick = $"g_{Guid.NewGuid():N}"[..14];

        var resposta = await factory.CompletarAsync(cadastro.TokenDeCadastro, nick);
        resposta.EnsureSuccessStatusCode();
        var token = (await resposta.Content.ReadFromJsonAsync<TokenResponse>())!;

        var dados = new NovoUsuario("Pessoa do Google", nick, conta.Email, Senha: string.Empty);
        return (new UsuarioLogado(dados, token.AccessToken, RefreshCookie.Extrair(resposta)!), conta);
    }

    public static async Task<PerfilDeLoginResponse> PerfilAsync(this RPGuildApiFactory factory, string accessToken)
    {
        using var cliente = factory.CriarClienteAutenticado(accessToken);
        return (await cliente.GetFromJsonAsync<PerfilDeLoginResponse>("/api/me"))!;
    }
}
