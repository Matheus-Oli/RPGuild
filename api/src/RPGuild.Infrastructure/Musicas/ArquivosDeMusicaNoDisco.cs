using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Musicas;

namespace RPGuild.Infrastructure.Musicas;

/// <param name="Pasta">Onde ficam os áudios ("Musicas:Pasta"). Em produção é um volume do Docker; sem configuração, uma
/// pasta na área de dados do usuário que roda a API.</param>
public sealed record MusicasOptions(string Pasta)
{
    public static MusicasOptions Ler(IConfiguration configuration)
    {
        var pasta = configuration["Musicas:Pasta"];
        return new(Path.GetFullPath(string.IsNullOrWhiteSpace(pasta)
            ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RPGuild", "musicas")
            : pasta));
    }
}

/// <summary>
/// As músicas numa pasta do disco da API, fora do Supabase (o tráfego grátis de lá não aguenta áudio).
/// </summary>
public sealed class ArquivosDeMusicaNoDisco(MusicasOptions options, ILogger<ArquivosDeMusicaNoDisco> logger) : IArquivosDeMusica
{
    // O disco é o mesmo do sistema e do Docker: as músicas param antes de enchê-lo.
    private const long FolgaDoDisco = 3L * 1024 * 1024 * 1024;

    public bool TemEspaco()
    {
        try
        {
            Directory.CreateDirectory(options.Pasta);
            return new DriveInfo(options.Pasta).AvailableFreeSpace > FolgaDoDisco;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or ArgumentException)
        {
            logger.LogError(ex, "A pasta das músicas ({Pasta}) não está disponível", options.Pasta);
            return false;
        }
    }

    public async Task<long?> GuardarAsync(
        string arquivo, ReadOnlyMemory<byte> comeco, Stream resto, long limite, CancellationToken cancellationToken)
    {
        // Só ganha o nome final depois de completo.
        var destino = Path.Combine(options.Pasta, arquivo);
        var parcial = destino + ".parcial";
        try
        {
            long total = comeco.Length;
            await using (var saida = new FileStream(parcial, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                await saida.WriteAsync(comeco, cancellationToken);
                var bloco = new byte[64 * 1024];
                int lidos;
                while ((lidos = await resto.ReadAsync(bloco, cancellationToken)) > 0)
                {
                    total += lidos;
                    if (total > limite)
                    {
                        return null;
                    }

                    await saida.WriteAsync(bloco.AsMemory(0, lidos), cancellationToken);
                }
            }

            File.Move(parcial, destino);
            return total;
        }
        finally
        {
            File.Delete(parcial);
        }
    }

    public string? Caminho(string arquivo)
    {
        if (FormatosDeMusica.TipoDoArquivo(arquivo) is null)
        {
            return null;
        }

        var caminho = Path.Combine(options.Pasta, arquivo);
        return File.Exists(caminho) ? caminho : null;
    }

    // O registro já saiu do banco: um arquivo órfão não justifica falhar a requisição.
    public void Apagar(string arquivo)
    {
        try
        {
            File.Delete(Path.Combine(options.Pasta, arquivo));
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            logger.LogWarning(ex, "Falha ao apagar a música {Arquivo} do disco", arquivo);
        }
    }
}
