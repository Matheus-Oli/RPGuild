using RPGuild.Domain.MapasMentais;

namespace RPGuild.Application.MapasMentais;

public interface IMapaMentalRepository
{
    /// <summary>
    /// Os mapas mentais da campanha (sem rastrear), do mais antigo ao mais novo.
    /// </summary>
    Task<IReadOnlyList<MapaMental>> ListarAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// O mapa mental, sem rastrear. Null se não existe ou não é da campanha.
    /// </summary>
    Task<MapaMental?> LerAsync(Guid campanhaId, Guid mapaId, CancellationToken cancellationToken);

    /// <summary>
    /// O mapa mental rastreado, travado até o fim da transação (SELECT ... FOR UPDATE): duas mudanças ao mesmo tempo
    /// entram uma depois da outra. Null se não existe ou não é da campanha.
    /// </summary>
    Task<MapaMental?> BuscarParaAlterarAsync(Guid campanhaId, Guid mapaId, CancellationToken cancellationToken);

    Task<int> ContarAsync(Guid campanhaId, CancellationToken cancellationToken);

    Task AdicionarAsync(MapaMental mapa, CancellationToken cancellationToken);

    void Remover(MapaMental mapa);

    /// <summary>
    /// Os conteúdos do mapa (ou de todos os da campanha, sem <paramref name="mapaId"/>) e das versões guardadas.
    /// </summary>
    Task<IReadOnlyList<string>> ConteudosAsync(Guid campanhaId, Guid? mapaId, CancellationToken cancellationToken);

    /// <summary>
    /// Se algum mapa ou versão, de qualquer campanha, usa a imagem deste path do storage.
    /// </summary>
    Task<bool> UsaImagemAsync(string path, CancellationToken cancellationToken);

    /// <summary>
    /// As versões guardadas, da mais nova à mais antiga, sem rastrear.
    /// </summary>
    Task<IReadOnlyList<VersaoDoMapaMental>> VersoesAsync(Guid mapaId, CancellationToken cancellationToken);

    Task<VersaoDoMapaMental?> VersaoAsync(Guid mapaId, Guid versaoId, CancellationToken cancellationToken);

    Task<DateTimeOffset?> UltimaVersaoEmAsync(Guid mapaId, CancellationToken cancellationToken);

    /// <summary>
    /// Guarda a versão (no próximo salvar) e apaga as mais antigas, para ficarem no máximo <paramref name="maximo"/>.
    /// </summary>
    Task GuardarVersaoAsync(VersaoDoMapaMental versao, int maximo, CancellationToken cancellationToken);

    /// <summary>
    /// Os comentários do mapa, do mais antigo ao mais novo, sem rastrear.
    /// </summary>
    Task<IReadOnlyList<ComentarioDoMapaMental>> ComentariosAsync(Guid mapaId, CancellationToken cancellationToken);

    Task<ComentarioDoMapaMental?> ComentarioAsync(Guid mapaId, Guid comentarioId, CancellationToken cancellationToken);

    Task<int> ContarComentariosAsync(Guid mapaId, CancellationToken cancellationToken);

    void Adicionar(ComentarioDoMapaMental comentario);

    void Remover(ComentarioDoMapaMental comentario);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
