using RPGuild.Domain.Musicas;

namespace RPGuild.Application.Musicas;

public interface IMusicaRepository
{
    /// <summary>
    /// As músicas da campanha (sem rastrear), na ordem de envio.
    /// </summary>
    Task<IReadOnlyList<MusicaDaCampanha>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// A música rastreada. Null se não existe ou não é da campanha.
    /// </summary>
    Task<MusicaDaCampanha?> BuscarAsync(Guid campanhaId, Guid musicaId, CancellationToken cancellationToken);

    /// <summary>
    /// O tocador (sem rastrear). Null se nada tocou ainda.
    /// </summary>
    Task<TocadorDaCampanha?> TocadorAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// O tocador rastreado e travado até o fim da transação, criado se ainda não existe. A trava também vale para o
    /// limite de espaço da campanha (dois envios ao mesmo tempo conferem um depois do outro).
    /// </summary>
    Task<TocadorDaCampanha> TocadorParaAlterarAsync(Guid campanhaId, DateTimeOffset agora, CancellationToken cancellationToken);

    Task AdicionarAsync(MusicaDaCampanha musica, CancellationToken cancellationToken);

    void Remover(MusicaDaCampanha musica);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}

/// <summary>
/// Porta para os arquivos de áudio (no disco da API, na Infrastructure). O nome vem sempre de
/// <see cref="FormatosDeMusica.NovoArquivo"/>.
/// </summary>
public interface IArquivosDeMusica
{
    /// <summary>
    /// Se dá para gravar agora: a pasta existe, aceita escrita e o disco tem folga.
    /// </summary>
    bool TemEspaco();

    /// <summary>
    /// Grava o começo já lido e o resto do envio. Devolve o tamanho, ou null (sem deixar arquivo) se passou do limite.
    /// </summary>
    Task<long?> GuardarAsync(
        string arquivo, ReadOnlyMemory<byte> comeco, Stream resto, long limite, CancellationToken cancellationToken);

    /// <summary>
    /// O caminho no disco, ou null se o nome é inválido ou o arquivo não existe.
    /// </summary>
    string? Caminho(string arquivo);

    /// <summary>
    /// Sem erro se já não existe.
    /// </summary>
    void Apagar(string arquivo);
}

/// <summary>
/// Quem está com a campanha aberta (as conexões do hub).
/// </summary>
public interface IPresencaNaCampanha
{
    /// <summary>
    /// Desde quando ninguém está com a campanha aberta; null se alguém está.
    /// </summary>
    DateTimeOffset? VaziaDesde(Guid campanhaId);
}
