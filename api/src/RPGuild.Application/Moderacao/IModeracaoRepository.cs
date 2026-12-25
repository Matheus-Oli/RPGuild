using RPGuild.Application.Taberna;
using RPGuild.Domain.Moderacao;
using RPGuild.Domain.Oficina;

namespace RPGuild.Application.Moderacao;

public sealed record DenunciaGuardada(Denuncia Denuncia, PessoaDaLista Quem);

public sealed record CriacaoDenunciada(ItemDaOficina Item, PessoaDaLista Autor, IReadOnlyList<DenunciaGuardada> Denuncias);

/// <param name="Autor">Null se a conta não existe mais.</param>
public sealed record DecisaoGuardada(DecisaoDaModeracao Decisao, PessoaDaLista? Autor);

public interface IModeracaoRepository
{
    Task<bool> EhAdministradorAsync(Guid userId, CancellationToken cancellationToken);

    Task<IReadOnlyList<Guid>> ListarAdministradoresAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Grava a denúncia. False se a pessoa já tinha denunciado a criação.
    /// </summary>
    Task<bool> DenunciarAsync(Denuncia denuncia, CancellationToken cancellationToken);

    Task<int> ContarAbertasAsync(Guid itemId, CancellationToken cancellationToken);

    /// <summary>
    /// As criações com denúncias abertas (sem rastrear): as com mais denúncias primeiro e, entre iguais, as que esperam há mais tempo.
    /// </summary>
    Task<IReadOnlyList<CriacaoDenunciada>> ListarAbertasAsync(int limite, CancellationToken cancellationToken);

    /// <summary>
    /// A criação e as denúncias abertas dela, rastreadas. Null se ela não existe ou não tem denúncia aberta.
    /// </summary>
    Task<(ItemDaOficina Item, IReadOnlyList<Denuncia> Denuncias)?> BuscarDenunciadaAsync(Guid itemId, CancellationToken cancellationToken);

    /// <summary>
    /// A criação rastreada, ou null.
    /// </summary>
    Task<ItemDaOficina?> BuscarItemAsync(Guid itemId, CancellationToken cancellationToken);

    /// <summary>
    /// A decisão rastreada, ou null.
    /// </summary>
    Task<DecisaoDaModeracao?> BuscarDecisaoAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// As decisões (sem rastrear), da mais nova à mais antiga.
    /// </summary>
    /// <param name="comContestacaoAberta">true: só as que esperam resposta. false: as outras.</param>
    Task<IReadOnlyList<DecisaoGuardada>> ListarDecisoesAsync(
        bool comContestacaoAberta, int pular, int limite, CancellationToken cancellationToken);

    Task<IReadOnlyList<AcaoDoAdministrador>> ListarHistoricoAsync(int pular, int limite, CancellationToken cancellationToken);

    void Adicionar(DecisaoDaModeracao decisao);

    void Adicionar(AcaoDoAdministrador acao);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
