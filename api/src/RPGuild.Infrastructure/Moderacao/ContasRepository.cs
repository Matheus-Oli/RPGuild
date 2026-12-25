using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Contas;
using RPGuild.Application.Moderacao;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.Moderacao;

public sealed class ContasRepository(AppDbContext db) : IContasRepository
{
    private const string EscapeDoLike = "\\";

    public async Task<IReadOnlyList<ContaGuardada>> ListarAsync(
        string? busca, bool soBloqueadas, DateTimeOffset agora, int pular, int limite, CancellationToken cancellationToken)
    {
        var usuarios = db.Users.AsNoTracking();
        if (soBloqueadas)
        {
            usuarios = usuarios.Where(u => u.BloqueadaEm != null && (u.BloqueadaAte == null || u.BloqueadaAte > agora));
        }

        if (busca is not null)
        {
            var parte = $"%{EscaparLike(busca)}%";
            usuarios = usuarios.Where(u =>
                EF.Functions.ILike(EF.Functions.Unaccent(u.Nome), EF.Functions.Unaccent(parte), EscapeDoLike)
                || EF.Functions.ILike(u.Nick, parte, EscapeDoLike)
                || EF.Functions.ILike(u.Email!, parte, EscapeDoLike));
        }

        // As canceladas contam: são as campanhas de quem foi banido.
        var campanhas = db.Campanhas.IgnoreQueryFilters();
        var lista = await usuarios
            .OrderByDescending(u => u.CreatedAt).ThenBy(u => u.Id)
            .Skip(pular)
            .Take(limite)
            .Select(u => new
            {
                Usuario = u,
                VistaEm = db.RefreshTokens.Where(t => t.UserId == u.Id).Max(t => (DateTimeOffset?)t.CreatedAt),
                ComoMestre = campanhas.Count(c => c.OwnerId == u.Id),
                Jogadores = db.MembrosDeCampanha
                    .Where(m => campanhas.Any(c => c.Id == m.CampaignId && c.OwnerId == u.Id))
                    .Select(m => m.UserId).Distinct().Count(),
            })
            .ToListAsync(cancellationToken);

        return
        [
            .. lista.Select(l =>
            {
                var u = l.Usuario;
                var bloqueio = u.BloqueadaEm is { } desde ? new BloqueioDaConta(desde, u.BloqueadaAte, u.MotivoDoBloqueio ?? string.Empty) : null;
                return new ContaGuardada(
                    u.Id, u.Nome, u.Nick, u.Email!, u.AvatarPath, u.CreatedAt, l.VistaEm, u.EhAdministrador, l.ComoMestre, l.Jogadores,
                    bloqueio?.Vale(agora) == true ? bloqueio : null);
            }),
        ];
    }

    public async Task<IReadOnlyDictionary<Guid, DateTimeOffset?>> BloqueadasAsync(DateTimeOffset agora, CancellationToken cancellationToken) =>
        await db.Users
            .Where(u => u.BloqueadaEm != null && (u.BloqueadaAte == null || u.BloqueadaAte > agora))
            .ToDictionaryAsync(u => u.Id, u => u.BloqueadaAte, cancellationToken);

    public Task GravarBloqueioAsync(Guid userId, BloqueioDaConta? bloqueio, CancellationToken cancellationToken)
    {
        DateTimeOffset? desde = bloqueio?.Desde;
        return db.Users.Where(u => u.Id == userId).ExecuteUpdateAsync(
            set => set
                .SetProperty(u => u.BloqueadaEm, desde)
                .SetProperty(u => u.BloqueadaAte, bloqueio == null ? null : bloqueio.Ate)
                .SetProperty(u => u.MotivoDoBloqueio, bloqueio == null ? null : bloqueio.Motivo),
            cancellationToken);
    }

    private static string EscaparLike(string texto) =>
        texto.Replace(EscapeDoLike, EscapeDoLike + EscapeDoLike).Replace("%", EscapeDoLike + "%").Replace("_", EscapeDoLike + "_");
}

/// <summary>
/// Lê do banco quem está bloqueado ao subir e a cada minuto (se alguém mudar direto no banco, vale em até um minuto).
/// </summary>
public sealed class AtualizacaoDosBloqueios(
    IServiceScopeFactory escopos, ContasBloqueadas bloqueadas, TimeProvider relogio, ILogger<AtualizacaoDosBloqueios> logger) : BackgroundService
{
    private static readonly TimeSpan Intervalo = TimeSpan.FromMinutes(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var espera = new PeriodicTimer(Intervalo);
        do
        {
            try
            {
                var mudancas = bloqueadas.Mudancas;
                await using var escopo = escopos.CreateAsyncScope();
                var contas = escopo.ServiceProvider.GetRequiredService<IContasRepository>();
                bloqueadas.Trocar(await contas.BloqueadasAsync(relogio.GetUtcNow(), stoppingToken), mudancas);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Não deu para ler do banco as contas bloqueadas");
            }
        }
        while (await espera.WaitForNextTickAsync(stoppingToken));
    }
}
