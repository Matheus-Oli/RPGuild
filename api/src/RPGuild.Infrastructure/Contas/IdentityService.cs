using System.Linq.Expressions;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Domain.Contas;
using RPGuild.Infrastructure.Identity;

namespace RPGuild.Infrastructure.Contas;

public sealed class IdentityService(UserManager<ApplicationUser> userManager, TimeProvider relogio) : IIdentityService
{
    private const string IndiceNick = "ix_users_nick_normalizado";
    private const string IndiceGoogle = "ix_users_google_subject";

    public async Task<Resultado<UsuarioResponse>> CriarUsuarioAsync(
        string nome, Nick nick, string email, string senha, CancellationToken cancellationToken)
    {
        if (await userManager.Users.AnyAsync(u => u.NickNormalizado == nick.Normalizado, cancellationToken))
        {
            return ErrosDeConta.NickEmUso;
        }

        var agora = relogio.GetUtcNow();
        var usuario = new ApplicationUser
        {
            Id = Guid.CreateVersion7(agora),
            Nome = nome,
            Nick = nick.Valor,
            NickNormalizado = nick.Normalizado,
            Email = email,
            UserName = email,
            CreatedAt = agora,
        };

        IdentityResult resultado;
        try
        {
            resultado = await userManager.CreateAsync(usuario, senha);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: IndiceNick })
        {
            // Dois cadastros simultâneos com o mesmo nick: o índice único decide.
            return ErrosDeConta.NickEmUso;
        }

        if (resultado.Errors.Any(e => e.Code is nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.DuplicateUserName)))
        {
            return ErrosDeConta.EmailEmUso;
        }

        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", resultado.Errors.Select(e => e.Code)));
        }

        return new UsuarioResponse(usuario.Id, usuario.Nome, usuario.Nick, email);
    }

    public async Task<Resultado<UsuarioResponse>> CriarUsuarioDoGoogleAsync(
        string nome, Nick nick, string email, string googleSubject, CancellationToken cancellationToken)
    {
        if (await userManager.Users.AnyAsync(u => u.NickNormalizado == nick.Normalizado, cancellationToken))
        {
            return ErrosDeConta.NickEmUso;
        }

        if (await userManager.Users.AnyAsync(u => u.GoogleSubject == googleSubject, cancellationToken))
        {
            return ErrosDeConta.GoogleJaCadastrado;
        }

        var agora = relogio.GetUtcNow();
        var usuario = new ApplicationUser
        {
            Id = Guid.CreateVersion7(agora),
            Nome = nome,
            Nick = nick.Valor,
            NickNormalizado = nick.Normalizado,
            Email = email,
            UserName = email,
            // O Google já verificou o endereço.
            EmailConfirmed = true,
            GoogleSubject = googleSubject,
            CreatedAt = agora,
        };

        IdentityResult resultado;
        try
        {
            // Sem senha: o password_hash fica null até a pessoa definir uma (no Perfil ou pelo "Esqueci a senha").
            resultado = await userManager.CreateAsync(usuario);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } violacao)
        {
            // Dois cadastros simultâneos: o índice único decide.
            return violacao.ConstraintName == IndiceGoogle ? ErrosDeConta.GoogleJaCadastrado : ErrosDeConta.NickEmUso;
        }

        if (resultado.Errors.Any(e => e.Code is nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.DuplicateUserName)))
        {
            return ErrosDeConta.EmailEmUso;
        }

        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", resultado.Errors.Select(e => e.Code)));
        }

        return new UsuarioResponse(usuario.Id, usuario.Nome, usuario.Nick, email);
    }

    public Task<DadosDoPerfil?> BuscarPorGoogleAsync(string googleSubject, CancellationToken cancellationToken) =>
        BuscarAsync(u => u.GoogleSubject == googleSubject, cancellationToken);

    public async Task VincularGoogleAsync(Guid userId, string googleSubject, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new InvalidOperationException($"O usuário {userId} sumiu antes de ligar o Google.");

        usuario.GoogleSubject = googleSubject;
        usuario.EmailConfirmed = true;

        var resultado = await userManager.UpdateAsync(usuario);
        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", resultado.Errors.Select(e => e.Code)));
        }
    }

    public async Task<Resultado<UsuarioResponse>> DefinirSenhaAsync(Guid userId, string senha, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(userId.ToString());
        if (usuario is null)
        {
            return ErrosDeConta.SessaoInvalida;
        }

        if (usuario.PasswordHash is not null)
        {
            return ErrosDeConta.ContaJaTemSenha;
        }

        var resultado = await userManager.AddPasswordAsync(usuario, senha);
        if (!resultado.Succeeded)
        {
            // A política de senha já foi conferida no request; outro erro aqui é inesperado.
            throw new InvalidOperationException(string.Join("; ", resultado.Errors.Select(e => e.Code)));
        }

        return new UsuarioResponse(usuario.Id, usuario.Nome, usuario.Nick, usuario.Email!);
    }

    public async Task<Resultado<UsuarioResponse>> VerificarCredenciaisAsync(
        string email, string senha, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByEmailAsync(email);
        if (usuario is null)
        {
            // Mesma resposta para e-mail inexistente e senha errada: não revela quais e-mails têm conta.
            return ErrosDeConta.CredenciaisInvalidas;
        }

        if (await ConferirSenhaAsync(usuario, senha, ErrosDeConta.CredenciaisInvalidas) is { } erro)
        {
            return erro;
        }

        return new UsuarioResponse(usuario.Id, usuario.Nome, usuario.Nick, usuario.Email!);
    }

    public async Task<DadosDeRedefinicao?> GerarTokenDeRedefinicaoAsync(string email, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByEmailAsync(email);
        if (usuario is null)
        {
            return null;
        }

        var token = await userManager.GeneratePasswordResetTokenAsync(usuario);
        return new DadosDeRedefinicao(usuario.Nome, usuario.Email!, new TokenOpaco(usuario.Id, token));
    }

    public async Task<bool> RedefinirSenhaAsync(TokenOpaco token, string novaSenha, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(token.UserId.ToString());
        if (usuario is null)
        {
            return false;
        }

        // O reset troca o security stamp: o mesmo token (e qualquer outro emitido antes) deixa de valer.
        var resultado = await userManager.ResetPasswordAsync(usuario, token.TokenIdentity, novaSenha);
        return resultado.Succeeded;
    }

    public async Task<Resultado<PerfilAtualizado>> AtualizarPerfilAsync(
        Guid userId, string nome, Nick nick, string? avatarPath, ApresentacaoDoPerfil apresentacao, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(userId.ToString());
        if (usuario is null)
        {
            return ErrosDeConta.SessaoInvalida;
        }

        if (await userManager.Users.AnyAsync(u => u.Id != userId && u.NickNormalizado == nick.Normalizado, cancellationToken))
        {
            return ErrosDeConta.NickEmUso;
        }

        var anterior = usuario.AvatarPath;
        usuario.Nome = nome;
        usuario.Nick = nick.Valor;
        usuario.NickNormalizado = nick.Normalizado;
        usuario.AvatarPath = avatarPath;
        usuario.Bio = apresentacao.Bio;
        usuario.CostumaJogarComo = apresentacao.CostumaJogarComo;
        usuario.SistemasFavoritos = [.. apresentacao.SistemasFavoritos];

        IdentityResult resultado;
        try
        {
            resultado = await userManager.UpdateAsync(usuario);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: IndiceNick })
        {
            // Outro usuário pegou o nick entre a consulta e o update.
            return ErrosDeConta.NickEmUso;
        }

        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", resultado.Errors.Select(e => e.Code)));
        }

        var perfil = Dados(usuario);
        return new PerfilAtualizado(perfil, anterior);
    }

    public async Task<Resultado<PreferenciasResponse>> AtualizarPreferenciasAsync(
        Guid userId, string? corDoDado, string? corDaBandeja, IReadOnlyList<string>? dadosSalvos, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(userId.ToString());
        if (usuario is null)
        {
            return ErrosDeConta.SessaoInvalida;
        }

        usuario.CorDoDado = corDoDado;
        usuario.CorDaBandeja = corDaBandeja;
        usuario.DadosSalvos = RegrasDePreferencias.DadosSalvos(usuario.DadosSalvos, dadosSalvos, corDoDado);
        if (RegrasDePreferencias.EhDadoPersonalizado(corDoDado))
        {
            usuario.DadoPersonalizado = corDoDado;
        }

        var resultado = await userManager.UpdateAsync(usuario);
        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", resultado.Errors.Select(e => e.Code)));
        }

        return new PreferenciasResponse(usuario.CorDoDado, usuario.CorDaBandeja, usuario.DadoPersonalizado, usuario.DadosSalvos);
    }

    public async Task<Resultado<DadosDeTrocaDeEmail>> PedirTrocaDeEmailAsync(
        Guid userId, string senha, string novoEmail, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(userId.ToString());
        if (usuario is null)
        {
            return ErrosDeConta.SessaoInvalida;
        }

        if (usuario.PasswordHash is null)
        {
            // A troca de e-mail é confirmada com a senha: quem entrou pelo Google define uma antes.
            return ErrosDeConta.ContaSemSenha;
        }

        if (await ConferirSenhaAsync(usuario, senha, ErrosDeConta.SenhaIncorreta) is { } erro)
        {
            return erro;
        }

        if (userManager.NormalizeEmail(novoEmail) == usuario.NormalizedEmail)
        {
            return ErrosDeConta.MesmoEmail;
        }

        if (await userManager.FindByEmailAsync(novoEmail) is not null)
        {
            return ErrosDeConta.EmailEmUso;
        }

        usuario.EmailPendente = novoEmail;
        var resultado = await userManager.UpdateAsync(usuario);
        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", resultado.Errors.Select(e => e.Code)));
        }

        // Mesmo provider (e validade) do token de redefinição; o propósito do token inclui o e-mail novo.
        var token = await userManager.GenerateChangeEmailTokenAsync(usuario, novoEmail);
        return new DadosDeTrocaDeEmail(usuario.Nome, novoEmail, new TokenOpaco(usuario.Id, token));
    }

    public async Task<Resultado<EmailTrocado>> ConfirmarTrocaDeEmailAsync(
        TokenOpaco token, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(token.UserId.ToString());
        if (usuario?.EmailPendente is not { } novoEmail)
        {
            return ErrosDeConta.TokenDeTrocaDeEmailInvalido;
        }

        var antigo = usuario.Email!;

        // Tudo sai no mesmo update do ChangeEmailAsync: UserName = e-mail, como no cadastro.
        usuario.UserName = novoEmail;
        usuario.EmailPendente = null;

        // O token só vale para o e-mail com que foi gerado, e a troca muda o security stamp: uso único.
        var resultado = await userManager.ChangeEmailAsync(usuario, novoEmail, token.TokenIdentity);
        if (resultado.Errors.Any(e => e.Code is nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.DuplicateUserName)))
        {
            return ErrosDeConta.EmailEmUso;
        }

        if (!resultado.Succeeded)
        {
            return ErrosDeConta.TokenDeTrocaDeEmailInvalido;
        }

        return new EmailTrocado(usuario.Id, usuario.Nome, antigo, novoEmail);
    }

    public async Task<Resultado<UsuarioResponse>> TrocarSenhaAsync(
        Guid userId, string atual, string nova, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(userId.ToString());
        if (usuario is null)
        {
            return ErrosDeConta.SessaoInvalida;
        }

        if (usuario.PasswordHash is null)
        {
            return ErrosDeConta.ContaSemSenha;
        }

        if (await ConferirSenhaAsync(usuario, atual, ErrosDeConta.SenhaIncorreta) is { } erro)
        {
            return erro;
        }

        var resultado = await userManager.ChangePasswordAsync(usuario, atual, nova);
        if (!resultado.Succeeded)
        {
            // A política de senha já foi conferida no request; outro erro aqui é inesperado.
            throw new InvalidOperationException(string.Join("; ", resultado.Errors.Select(e => e.Code)));
        }

        return new UsuarioResponse(usuario.Id, usuario.Nome, usuario.Nick, usuario.Email!);
    }

    public async Task<Resultado<DadosDoPerfil>> ConferirSenhaAsync(Guid userId, string senha, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(userId.ToString());
        if (usuario is null)
        {
            return ErrosDeConta.SessaoInvalida;
        }

        if (await ConferirSenhaAsync(usuario, senha, ErrosDeConta.SenhaIncorreta) is { } erro)
        {
            return erro;
        }

        return Dados(usuario);
    }

    public async Task ExcluirAsync(Guid userId, CancellationToken cancellationToken)
    {
        var usuario = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new InvalidOperationException($"O usuário {userId} sumiu no meio da exclusão da conta.");

        var resultado = await userManager.DeleteAsync(usuario);
        if (!resultado.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", resultado.Errors.Select(e => e.Code)));
        }
    }

    /// <summary>
    /// Confere a senha com o bloqueio do login: o contador é o mesmo para login, troca de e-mail e troca de senha.
    /// Conta bloqueada dá <see cref="ErrosDeConta.ContaBloqueada"/> mesmo com a senha certa; senha errada soma um erro
    /// (e bloqueia no quinto); senha certa zera o contador. Devolve null se a senha confere.
    /// </summary>
    private async Task<Erro?> ConferirSenhaAsync(ApplicationUser usuario, string senha, Erro senhaErrada)
    {
        if (await userManager.IsLockedOutAsync(usuario))
        {
            return ErrosDeConta.ContaBloqueada;
        }

        if (!await userManager.CheckPasswordAsync(usuario, senha))
        {
            await userManager.AccessFailedAsync(usuario);
            return await userManager.IsLockedOutAsync(usuario) ? ErrosDeConta.ContaBloqueada : senhaErrada;
        }

        await userManager.ResetAccessFailedCountAsync(usuario);
        return null;
    }

    public Task<DadosDoPerfil?> BuscarPerfilAsync(Guid userId, CancellationToken cancellationToken) =>
        BuscarAsync(u => u.Id == userId, cancellationToken);

    public Task<DadosDoPerfil?> BuscarPorEmailAsync(string email, CancellationToken cancellationToken)
    {
        var normalizado = userManager.NormalizeEmail(email);
        return BuscarAsync(u => u.NormalizedEmail == normalizado, cancellationToken);
    }

    public Task<DadosDoPerfil?> BuscarPorNickAsync(string nickNormalizado, CancellationToken cancellationToken) =>
        BuscarAsync(u => u.NickNormalizado == nickNormalizado, cancellationToken);

    private Task<DadosDoPerfil?> BuscarAsync(Expression<Func<ApplicationUser, bool>> filtro, CancellationToken cancellationToken) =>
        userManager.Users
            .Where(filtro)
            .Select(u => new DadosDoPerfil(
                u.Id, u.Nome, u.Nick, u.Email!, u.AvatarPath, u.CorDoDado, u.CorDaBandeja, u.PasswordHash != null, u.GoogleSubject, u.CreatedAt,
                u.DadoPersonalizado, new ApresentacaoDoPerfil(u.Bio, u.CostumaJogarComo, u.SistemasFavoritos), u.DadosSalvos, u.EhAdministrador,
                u.BloqueadaEm == null ? null : new BloqueioDaConta(u.BloqueadaEm.Value, u.BloqueadaAte, u.MotivoDoBloqueio ?? string.Empty)))
            .SingleOrDefaultAsync(cancellationToken);

    private static DadosDoPerfil Dados(ApplicationUser u) =>
        new(u.Id, u.Nome, u.Nick, u.Email!, u.AvatarPath, u.CorDoDado, u.CorDaBandeja, u.PasswordHash is not null, u.GoogleSubject, u.CreatedAt,
            u.DadoPersonalizado, new ApresentacaoDoPerfil(u.Bio, u.CostumaJogarComo, u.SistemasFavoritos), u.DadosSalvos, u.EhAdministrador,
            u.BloqueadaEm is { } desde ? new BloqueioDaConta(desde, u.BloqueadaAte, u.MotivoDoBloqueio ?? string.Empty) : null);
}
