using FluentValidation;
using RPGuild.Application.Comum;

namespace RPGuild.Application.Campanhas;

/// <param name="UsarTemaDoSistema">Usa o visual do sistema da campanha. Ligado quando a pessoa nunca escolheu.</param>
public sealed record PreferenciasNaCampanhaResponse(bool UsarTemaDoSistema)
{
    public static readonly PreferenciasNaCampanhaResponse Padrao = new(UsarTemaDoSistema: true);
}

/// <param name="UsarTemaDoSistema">Obrigatório.</param>
public sealed record MudarPreferenciasNaCampanhaRequest(bool? UsarTemaDoSistema);

public sealed class MudarPreferenciasNaCampanhaRequestValidator : AbstractValidator<MudarPreferenciasNaCampanhaRequest>
{
    public MudarPreferenciasNaCampanhaRequestValidator()
    {
        RuleFor(r => r.UsarTemaDoSistema).NotNull().WithMessage("Informe se o tema do sistema fica ligado.");
    }
}

public interface IPreferenciasNaCampanhaRepository
{
    Task<PreferenciasNaCampanhaResponse?> BuscarAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken);

    Task SalvarAsync(Guid userId, Guid campanhaId, bool usarTemaDoSistema, DateTimeOffset agora, CancellationToken cancellationToken);
}

/// <summary>
/// As preferências de quem pede na campanha (mestre ou jogador): cada um só lê e muda as próprias.
/// </summary>
public sealed class PreferenciasNaCampanhaService(
    IPreferenciasNaCampanhaRepository preferencias, AcessoACampanha acessos, TimeProvider relogio)
{
    public async Task<Resultado<PreferenciasNaCampanhaResponse>> BuscarAsync(
        Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return await preferencias.BuscarAsync(userId, campanhaId, cancellationToken) ?? PreferenciasNaCampanhaResponse.Padrao;
    }

    public async Task<Resultado<PreferenciasNaCampanhaResponse>> MudarAsync(
        Guid userId, Guid campanhaId, MudarPreferenciasNaCampanhaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        await preferencias.SalvarAsync(userId, campanhaId, request.UsarTemaDoSistema!.Value, relogio.GetUtcNow(), cancellationToken);
        return new PreferenciasNaCampanhaResponse(request.UsarTemaDoSistema.Value);
    }
}
