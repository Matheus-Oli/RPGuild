using RPGuild.Domain.Fichas;

namespace RPGuild.Application.Fichas;

public interface IFichaRepository
{
    Task AdicionarAsync(Ficha ficha, CancellationToken cancellationToken);

    /// <summary>
    /// A ficha rastreada (pode ser alterada e salva), com o mestre e o dono.
    /// </summary>
    Task<FichaGuardada?> BuscarAsync(Guid fichaId, CancellationToken cancellationToken);

    /// <summary>
    /// Como <see cref="BuscarAsync"/>, mas trava a linha até o fim da transação (SELECT ... FOR UPDATE): dois PATCH ao
    /// mesmo tempo fazem o merge um depois do outro, sem perder chaves. Só dentro de uma transação.
    /// </summary>
    Task<FichaGuardada?> BuscarParaAlterarAsync(Guid fichaId, CancellationToken cancellationToken);

    /// <summary>
    /// Fichas da campanha, as atualizadas mais recentemente primeiro. Com <paramref name="donoId"/>, só as dele.
    /// </summary>
    Task<IReadOnlyList<FichaDaLista>> ListarDaCampanhaAsync(
        Guid campanhaId, Guid mestreId, Guid? donoId, CancellationToken cancellationToken);

    /// <summary>
    /// Os personagens prontos da campanha, por nome, com o dono atual e sem rastrear.
    /// </summary>
    Task<IReadOnlyList<ProntaGuardada>> ListarProntasAsync(Guid campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// A campanha da ficha, sem carregar nem rastrear a ficha (para travar o jogador antes dela). Null se não existe.
    /// </summary>
    Task<Guid?> CampanhaDaFichaAsync(Guid fichaId, CancellationToken cancellationToken);

    /// <summary>
    /// Se o jogador já está com um personagem pronto na campanha.
    /// </summary>
    Task<bool> TemProntaAsync(Guid campanhaId, Guid jogadorId, CancellationToken cancellationToken);

    /// <summary>
    /// As fichas do dono na campanha, rastreadas (podem ser alteradas e salvas).
    /// </summary>
    Task<IReadOnlyList<Ficha>> DoDonoNaCampanhaAsync(Guid campanhaId, Guid donoId, CancellationToken cancellationToken);

    /// <summary>
    /// Os dados (JSON) das fichas dos jogadores da campanha, sem as do mestre (NPCs).
    /// </summary>
    Task<IReadOnlyList<string>> DadosDosJogadoresAsync(Guid campanhaId, Guid mestreId, CancellationToken cancellationToken);

    /// <summary>
    /// Quais dos ids são de fichas que existem (de qualquer dono e campanha).
    /// </summary>
    Task<IReadOnlyCollection<Guid>> ExistentesAsync(IReadOnlyCollection<Guid> fichaIds, CancellationToken cancellationToken);

    void Remover(Ficha ficha);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
