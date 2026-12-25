using Microsoft.Extensions.Logging;
using RPGuild.Application.Comum;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Contas;

namespace RPGuild.Application.Contas;

public sealed class AuthService(
    IIdentityService identity,
    ITokenService tokens,
    RefreshTokenService refreshTokens,
    BloqueioNaEntrada bloqueios,
    INotificador notificador,
    FrontOptions front,
    ILogger<AuthService> logger) : IAuthService
{
    public async Task<NickDisponivelResponse> NickDisponivelAsync(NickDisponivelRequest request, CancellationToken cancellationToken) =>
        new(await identity.BuscarPorNickAsync(Nick.Normalizar(request.Nick), cancellationToken) is null);

    public async Task<Resultado<UsuarioResponse>> RegistrarAsync(RegistrarRequest request, CancellationToken cancellationToken)
    {
        var criado = await identity.CriarUsuarioAsync(
            request.Nome.Trim(), Nick.Criar(request.Nick), request.Email.Trim(), request.Senha, cancellationToken);

        if (criado.Sucesso)
        {
            await notificador.NotificarAsync(criado.Valor!.Id, new BoasVindas(), cancellationToken);
        }

        return criado;
    }

    public async Task<Resultado<SessaoAutenticada>> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var credenciais = await identity.VerificarCredenciaisAsync(request.Email.Trim(), request.Senha, cancellationToken);
        if (!credenciais.Sucesso)
        {
            return credenciais.Erro!;
        }

        // Só depois da senha certa: quem não é o dono da conta não fica sabendo que ela está bloqueada.
        var usuario = credenciais.Valor!;
        if (await identity.BuscarPerfilAsync(usuario.Id, cancellationToken) is { } perfil && bloqueios.Conferir(perfil) is { } bloqueio)
        {
            return bloqueio;
        }

        var refresh = await refreshTokens.EmitirAsync(usuario.Id, cancellationToken);
        return new SessaoAutenticada(tokens.GerarAccessToken(usuario, refresh.FamilyId), refresh);
    }

    public async Task<Resultado<SessaoAutenticada>> RenovarAsync(string? refreshToken, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            return ErrosDeConta.SessaoInvalida;
        }

        // Antes de trocar o token: ele continua valendo para depois da suspensão.
        if (await refreshTokens.DonoAsync(refreshToken, cancellationToken) is { } donoId
            && await identity.BuscarPerfilAsync(donoId, cancellationToken) is { } dono
            && bloqueios.Conferir(dono) is { } bloqueio)
        {
            return bloqueio;
        }

        var rotacao = await refreshTokens.RotacionarAsync(refreshToken, cancellationToken);
        if (!rotacao.Sucesso)
        {
            return rotacao.Erro!;
        }

        var refresh = rotacao.Valor!;
        var perfil = await identity.BuscarPerfilAsync(refresh.UserId, cancellationToken);
        if (perfil is null)
        {
            return ErrosDeConta.SessaoInvalida;
        }

        var usuario = new UsuarioResponse(perfil.Id, perfil.Nome, perfil.Nick, perfil.Email);
        return new SessaoAutenticada(tokens.GerarAccessToken(usuario, refresh.FamilyId), refresh);
    }

    public async Task<Resultado<Vazio>> EsqueciSenhaAsync(EsqueciSenhaRequest request, CancellationToken cancellationToken)
    {
        var email = request.Email.Trim();
        var dados = await identity.GerarTokenDeRedefinicaoAsync(email, cancellationToken);
        if (dados is null)
        {
            // A resposta é a mesma de quando a conta existe: não revela quais e-mails têm conta.
            logger.LogInformation("Pedido de redefinição para um e-mail sem conta: {Email}", MascaraDeEmail.Mascarar(email));
            return Vazio.Valor;
        }

        // Só o token opaco vai na URL; o e-mail não.
        var link = $"{front.BaseUrl.TrimEnd('/')}/redefinir-senha?token={dados.Token.Codificar()}";
        await notificador.NotificarAsync(dados.Token.UserId, new RedefinicaoDeSenha(link), cancellationToken);

        return Vazio.Valor;
    }

    public async Task<Resultado<Vazio>> RedefinirSenhaAsync(RedefinirSenhaRequest request, CancellationToken cancellationToken)
    {
        var token = TokenOpaco.Decodificar(request.Token);
        if (token is null || !await identity.RedefinirSenhaAsync(token, request.NovaSenha, cancellationToken))
        {
            return ErrosDeConta.TokenDeRedefinicaoInvalido;
        }

        // Quem pediu o reset pode estar tirando um invasor da conta: todas as sessões caem.
        await refreshTokens.RevogarOutrasSessoesAsync(token.UserId, sessaoAtual: null, cancellationToken);
        return Vazio.Valor;
    }

    public async Task LogoutAsync(string? refreshToken, CancellationToken cancellationToken)
    {
        // Logout é idempotente: sem cookie ou com token já revogado, só não há o que revogar.
        if (!string.IsNullOrWhiteSpace(refreshToken))
        {
            await refreshTokens.RevogarAsync(refreshToken, cancellationToken);
        }
    }
}
