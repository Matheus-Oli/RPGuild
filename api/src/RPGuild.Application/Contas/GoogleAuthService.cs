using RPGuild.Application.Comum;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.Contas;

namespace RPGuild.Application.Contas;

/// <summary>
/// "Continuar com Google" (<c>POST /api/auth/google</c> e <c>/google/complete</c>). O ID token vem do Google Identity
/// Services no front e é validado aqui; a sessão aberta é a mesma do login por senha.
/// </summary>
public sealed class GoogleAuthService(
    IValidadorDoGoogle google,
    ITokenDeCadastroDoGoogle tokensDeCadastro,
    IIdentityService identity,
    ITokenService tokens,
    RefreshTokenService refreshTokens,
    BloqueioNaEntrada bloqueios,
    INotificador notificador)
{
    /// <summary>
    /// Entra com a conta ligada ao Google. Sem ela, liga o Google à conta com o mesmo e-mail (e confirma o e-mail).
    /// Sem nenhuma, não cria nada: devolve o token de cadastro para a pessoa escolher o nick.
    /// </summary>
    public async Task<Resultado<EntradaComGoogle>> EntrarAsync(EntrarComGoogleRequest request, CancellationToken cancellationToken)
    {
        if (!google.Habilitado)
        {
            return ErrosDeConta.GoogleIndisponivel;
        }

        var identidade = await google.ValidarAsync(request.IdToken, cancellationToken);
        if (identidade is null || !identidade.EmailVerificado)
        {
            // E-mail não verificado no Google não prova que o endereço é da pessoa: não liga nem cria conta.
            return ErrosDeConta.TokenDoGoogleInvalido;
        }

        if (await identity.BuscarPorGoogleAsync(identidade.Subject, cancellationToken) is { } ligado)
        {
            return await EntrarAsync(ligado, cancellationToken);
        }

        if (await identity.BuscarPorEmailAsync(identidade.Email, cancellationToken) is { } doEmail)
        {
            if (doEmail.GoogleSubject is not null)
            {
                return ErrosDeConta.GoogleDeOutraConta;
            }

            await identity.VincularGoogleAsync(doEmail.Id, identidade.Subject, cancellationToken);
            return await EntrarAsync(doEmail, cancellationToken);
        }

        var token = tokensDeCadastro.Gerar(new CadastroDoGoogle(identidade.Subject, identidade.Email, identidade.Nome));
        return new EntradaComGoogle(null, new CadastroPendenteDoGoogleResponse(true, token, identidade.Nome, identidade.Email));
    }

    /// <summary>
    /// Cria a conta sem senha (e-mail confirmado, sem foto, Google ligado) com o nick e o nome escolhidos, e entra.
    /// </summary>
    public async Task<Resultado<SessaoAutenticada>> CompletarCadastroAsync(
        CompletarCadastroDoGoogleRequest request, CancellationToken cancellationToken)
    {
        if (!google.Habilitado)
        {
            return ErrosDeConta.GoogleIndisponivel;
        }

        if (await tokensDeCadastro.LerAsync(request.TokenDeCadastro) is not { } cadastro)
        {
            return ErrosDeConta.TokenDeCadastroInvalido;
        }

        var criado = await identity.CriarUsuarioDoGoogleAsync(
            request.Nome.Trim(), Nick.Criar(request.Nick), cadastro.Email, cadastro.Subject, cancellationToken);
        if (!criado.Sucesso)
        {
            return criado.Erro!;
        }

        var usuario = criado.Valor!;
        await notificador.NotificarAsync(usuario.Id, new BoasVindas(), cancellationToken);

        var refresh = await refreshTokens.EmitirAsync(usuario.Id, cancellationToken);
        return new SessaoAutenticada(tokens.GerarAccessToken(usuario, refresh.FamilyId), refresh);
    }

    private async Task<Resultado<EntradaComGoogle>> EntrarAsync(DadosDoPerfil perfil, CancellationToken cancellationToken)
    {
        if (bloqueios.Conferir(perfil) is { } bloqueio)
        {
            return bloqueio;
        }

        var usuario = new UsuarioResponse(perfil.Id, perfil.Nome, perfil.Nick, perfil.Email);
        var refresh = await refreshTokens.EmitirAsync(usuario.Id, cancellationToken);
        return new EntradaComGoogle(new SessaoAutenticada(tokens.GerarAccessToken(usuario, refresh.FamilyId), refresh), null);
    }
}
