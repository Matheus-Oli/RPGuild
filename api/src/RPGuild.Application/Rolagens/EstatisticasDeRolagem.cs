using System.Text.Json.Serialization;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Taberna;
using RPGuild.Domain.Contas;
using RPGuild.Domain.Rolagens;

namespace RPGuild.Application.Rolagens;

/// <summary>
/// As rolagens de uma pessoa num sistema, desde que a contagem começou.
/// </summary>
/// <param name="Criticos">20 natural (D&amp;D), sucesso crítico (Call of Cthulhu e Fabula Ultima).</param>
/// <param name="FalhasCriticas">1 natural (D&amp;D), desastre (Call of Cthulhu), Fumble (Fabula Ultima).</param>
public sealed record EstatisticaDoSistemaResponse(
    SistemaDaCampanhaResponse Sistema,
    int Total,
    [property: JsonPropertyName("criticals")] int Criticos,
    [property: JsonPropertyName("fumbles")] int FalhasCriticas);

public interface IEstatisticasDeRolagemRepository
{
    /// <summary>
    /// Soma uma rolagem à conta da pessoa no sistema, na transação de quem chama. Duas ao mesmo tempo somam as duas.
    /// </summary>
    Task SomarAsync(Guid userId, int sistemaId, Critico critico, CancellationToken cancellationToken);

    /// <summary>
    /// Um item por sistema em que a pessoa já rolou, o mais rolado primeiro.
    /// </summary>
    Task<EstatisticaDoSistemaResponse[]> ListarAsync(Guid userId, CancellationToken cancellationToken);
}

/// <summary>
/// As estatísticas do perfil (<c>GET /api/users/{nick}/roll-stats</c>), iguais para qualquer pessoa logada. Só contam as
/// rolagens que a mesa viu, então não dizem nada das escondidas.
/// </summary>
public sealed class EstatisticasDeRolagem(IIdentityService identity, IEstatisticasDeRolagemRepository estatisticas)
{
    /// <summary>
    /// Conta a rolagem recém-criada (só a pública) ou recém-revelada. Chame uma vez em cada um desses momentos.
    /// </summary>
    public Task ContarAsync(Rolagem rolagem, int sistemaId, CancellationToken cancellationToken) =>
        rolagem.Visibilidade == VisibilidadeDaRolagem.Publica || rolagem.Revelada
            ? estatisticas.SomarAsync(rolagem.UserId, sistemaId, CriticoDaRolagem.Ler(sistemaId, rolagem), cancellationToken)
            : Task.CompletedTask;

    public async Task<Resultado<EstatisticaDoSistemaResponse[]>> ObterAsync(string nick, CancellationToken cancellationToken)
    {
        var dono = Nick.EhValido(nick) ? await identity.BuscarPorNickAsync(Nick.Normalizar(nick), cancellationToken) : null;
        if (dono is null)
        {
            return ErrosDaTaberna.PerfilNaoEncontrado;
        }

        return await estatisticas.ListarAsync(dono.Id, cancellationToken);
    }
}
