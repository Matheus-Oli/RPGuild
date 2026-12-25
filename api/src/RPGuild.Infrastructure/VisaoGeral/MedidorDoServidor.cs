using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using RPGuild.Application.VisaoGeral;
using RPGuild.Infrastructure.Musicas;
using RPGuild.Infrastructure.Persistence;

namespace RPGuild.Infrastructure.VisaoGeral;

/// <summary>
/// Os limites de hoje: banco e imagens do plano grátis do Supabase, e o teto de músicas do backup (deploy/backup.sh).
/// </summary>
public sealed record LimitesDeUso(long Banco, long Imagens, long Musicas)
{
    private const long Mb = 1024 * 1024;

    public static LimitesDeUso Ler(IConfiguration configuration) => new(
        configuration.GetValue("Uso:BancoMb", 500L) * Mb,
        configuration.GetValue("Uso:ImagensMb", 1024L) * Mb,
        configuration.GetValue("Uso:MusicasMb", 6 * 1024L) * Mb);
}

public sealed class MedidorDoServidor(
    AppDbContext db, LimitesDeUso limites, MusicasOptions musicas, ErrosRecentes erros, ServidorNoAr noAr) : IMedidorDoServidor
{
    /// <summary>
    /// Escrito pelo backup.sh no volume das músicas: "ok|falhou", a hora (epoch) e, se falhou, a etapa.
    /// </summary>
    public const string ArquivoDoBackup = ".backup-status";

    public DateTimeOffset NoArDesde => noAr.Desde;

    public async Task<UsoDoServidorResponse> UsoAsync(CancellationToken cancellationToken)
    {
        var (discoUsado, discoTotal) = Disco();
        var (memoriaUsada, memoriaTotal) = Memoria();
        return new UsoDoServidorResponse(
            new(await db.Database.SqlQuery<long>($"SELECT pg_database_size(current_database()) AS \"Value\"").SingleAsync(cancellationToken), limites.Banco),
            new(await ImagensAsync(cancellationToken), limites.Imagens),
            new(TamanhoDasMusicas(), limites.Musicas),
            new(discoUsado, discoTotal),
            new(memoriaUsada, memoriaTotal));
    }

    public IReadOnlyList<ErroDoSiteResponse> Erros() => erros.Listar();

    public BackupResponse? Backup()
    {
        try
        {
            var partes = File.ReadAllText(Path.Combine(musicas.Pasta, ArquivoDoBackup)).Trim().Split(' ', 3);
            return partes.Length >= 2 && long.TryParse(partes[1], NumberStyles.None, CultureInfo.InvariantCulture, out var epoch)
                ? new BackupResponse(DateTimeOffset.FromUnixTimeSeconds(epoch), partes[0] == "ok", partes.ElementAtOrDefault(2))
                : null;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            return null;
        }
    }

    // O schema "storage" só existe no Supabase; no Postgres local não há o que medir.
    private async Task<long?> ImagensAsync(CancellationToken cancellationToken)
    {
        var existe = await db.Database
            .SqlQuery<bool>($"""
                SELECT COALESCE(has_schema_privilege(to_regnamespace('storage'), 'USAGE')
                    AND has_table_privilege(to_regclass('storage.objects'), 'SELECT'), false) AS "Value"
                """)
            .SingleAsync(cancellationToken);
        return existe
            ? await db.Database
                .SqlQuery<long>($"SELECT COALESCE(SUM((metadata->>'size')::bigint), 0)::bigint AS \"Value\" FROM storage.objects")
                .SingleAsync(cancellationToken)
            : null;
    }

    private long? TamanhoDasMusicas()
    {
        try
        {
            return new DirectoryInfo(musicas.Pasta).EnumerateFiles().Sum(f => f.Length);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            return null;
        }
    }

    private (long? Usado, long? Total) Disco()
    {
        try
        {
            var disco = new DriveInfo(musicas.Pasta);
            return (disco.TotalSize - disco.AvailableFreeSpace, disco.TotalSize);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or ArgumentException)
        {
            return (null, null);
        }
    }

    // Dentro do contêiner, o /proc/meminfo é o da VM inteira.
    private static (long? Usado, long? Total) Memoria()
    {
        try
        {
            var linhas = File.ReadLines("/proc/meminfo")
                .Select(l => l.Split([':', ' '], StringSplitOptions.RemoveEmptyEntries))
                .Where(l => l.Length >= 2)
                .ToDictionary(l => l[0], l => l[1]);
            var total = long.Parse(linhas["MemTotal"], CultureInfo.InvariantCulture) * 1024;
            return (total - (long.Parse(linhas["MemAvailable"], CultureInfo.InvariantCulture) * 1024), total);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or KeyNotFoundException or FormatException)
        {
            return (null, null);
        }
    }
}

/// <summary>
/// Desde quando esta instância está no ar (os erros recentes contam a partir daí).
/// </summary>
public sealed record ServidorNoAr(DateTimeOffset Desde);
