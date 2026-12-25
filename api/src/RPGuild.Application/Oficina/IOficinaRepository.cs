using RPGuild.Application.Taberna;
using RPGuild.Domain.Oficina;

namespace RPGuild.Application.Oficina;

/// <param name="SalvoId">A cópia de quem está vendo, ou null.</param>
/// <param name="Denunciado">Quem está vendo já denunciou.</param>
public sealed record ItemGuardado(ItemDaOficina Item, PessoaDaLista Autor, int Salvamentos, Guid? SalvoId, bool Denunciado);

/// <param name="VersaoAtual">A do item de agora; null se o autor apagou. Com o item fora do ar, é a da cópia: não há o que atualizar.</param>
public sealed record SalvoGuardado(ItemSalvo Salvo, PessoaDaLista? Autor, int? VersaoAtual);

/// <param name="Busca">Parte do nome da criação, do autor ou do nick dele, sem ligar para acento.</param>
/// <param name="SoDeAmigos">Só as dos amigos de quem vê.</param>
/// <param name="MaisSalvas">As mais salvas primeiro; senão, as mais novas.</param>
public sealed record FiltroDaComunidade(int? SistemaId, string? Tipo, string? Busca, bool SoDeAmigos, bool MaisSalvas);

public interface IOficinaRepository
{
    /// <summary>
    /// As públicas de todo mundo (sem rastrear).
    /// </summary>
    Task<IReadOnlyList<ItemGuardado>> ListarDaComunidadeAsync(
        FiltroDaComunidade filtro, Guid quemVe, int pular, int limite, CancellationToken cancellationToken);

    /// <summary>
    /// Os itens do autor (sem rastrear), do mais novo ao mais antigo.
    /// </summary>
    Task<IReadOnlyList<ItemGuardado>> ListarDoAutorAsync(
        Guid autorId, Guid quemVe, bool soPublicas, CancellationToken cancellationToken);

    /// <summary>
    /// O item (sem rastrear) do link, público ou não. Fora do ar, só para o autor.
    /// </summary>
    Task<ItemGuardado?> VerPorCodigoAsync(string codigo, Guid quemVe, CancellationToken cancellationToken);

    /// <summary>
    /// O item rastreado. Null se não existe ou não é do autor.
    /// </summary>
    Task<ItemDaOficina?> BuscarAsync(Guid autorId, Guid id, CancellationToken cancellationToken);

    Task<int> ContarDoAutorAsync(Guid autorId, bool soPublicas, CancellationToken cancellationToken);

    Task AdicionarAsync(ItemDaOficina item, CancellationToken cancellationToken);

    void Remover(ItemDaOficina item);

    /// <summary>
    /// As cópias da pessoa (sem rastrear), da mais nova à mais antiga.
    /// </summary>
    Task<IReadOnlyList<SalvoGuardado>> ListarSalvosAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// A cópia rastreada, com o item de agora (null se o autor apagou). Null se não existe ou não é da pessoa.
    /// </summary>
    Task<(ItemSalvo Salvo, ItemDaOficina? Item)?> BuscarSalvoAsync(Guid userId, Guid id, CancellationToken cancellationToken);

    Task<int> ContarSalvosAsync(Guid userId, CancellationToken cancellationToken);

    /// <summary>
    /// Grava a cópia. Se a pessoa já tinha salvado o item (dois cliques), não faz nada.
    /// </summary>
    Task SalvarCopiaAsync(ItemSalvo salvo, CancellationToken cancellationToken);

    void RemoverSalvo(ItemSalvo salvo);

    /// <summary>
    /// As cópias rastreadas de quem ainda não foi avisado de uma mudança do item.
    /// </summary>
    Task<IReadOnlyList<ItemSalvo>> ParaAvisarAsync(Guid itemId, CancellationToken cancellationToken);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
