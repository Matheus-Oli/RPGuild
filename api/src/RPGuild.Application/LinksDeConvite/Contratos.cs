using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.LinksDeConvite;

namespace RPGuild.Application.LinksDeConvite;

/// <summary>
/// O link ativo, para quem pode compartilhar. O front monta o endereço com o código.
/// </summary>
public sealed record LinkDeConviteResponse(string Codigo, DateTimeOffset CriadoEm, DateTimeOffset ExpiraEm)
{
    public static LinkDeConviteResponse De(LinkDeConvite link) => new(link.Codigo, link.CreatedAt, link.ExpiresAt);
}

/// <summary>
/// O que quem abriu o link vê antes de confirmar. Da mesa, só o mestre e quantos jogadores: os nomes, só depois de entrar.
/// </summary>
/// <param name="Tipo">Um dos <see cref="TiposDeLink"/>.</param>
/// <param name="Situacao">Uma das <see cref="SituacoesDoLink"/>, para quem pede.</param>
/// <param name="Pessoa">Quem convida: o futuro amigo ou o mestre.</param>
/// <param name="Campanha">Null no link de amizade.</param>
/// <param name="TotalDeJogadores">Sem o mestre. Null no link de amizade.</param>
public sealed record ConviteDoLinkResponse(
    string Tipo,
    string Situacao,
    PessoaDaCampanhaResponse Pessoa,
    CampanhaDoCardResponse? Campanha,
    int? TotalDeJogadores,
    DateTimeOffset ExpiraEm);

/// <summary>
/// O que a prévia do link mostra ao ser colado no WhatsApp, Discord etc. É público: quem tem o link vê. Só isto, sem ids,
/// nicks nem quem joga.
/// </summary>
/// <param name="Tipo">Um dos <see cref="TiposDeLink"/>.</param>
/// <param name="Nome">Quem convida.</param>
/// <param name="CampanhaNome">Null no link de amizade.</param>
/// <param name="ImagemUrl">O banner ou a capa da campanha; na amizade, o avatar. Null se não há.</param>
public sealed record PreviaDoLinkResponse(string Tipo, string Nome, string? CampanhaNome, string? ImagemUrl);

public static class TiposDeLink
{
    public const string Amizade = "friend";
    public const string Campanha = "campaign";
}

public static class SituacoesDoLink
{
    /// <summary>Pode confirmar.</summary>
    public const string Aberto = "open";

    /// <summary>O link é da própria pessoa (ou ela é o mestre).</summary>
    public const string Proprio = "own";

    /// <summary>Já é amigo ou já joga na campanha.</summary>
    public const string JaEntrou = "already_in";
}

public static class ErrosDeLink
{
    /// <summary>
    /// O mesmo para inexistente, trocado, desativado e vencido: o código errado não revela nada.
    /// </summary>
    public static readonly Erro LinkInvalido = new(
        TipoErro.NaoEncontrado, "Link inválido", "Este link de convite venceu, foi desativado ou não existe.");

    public static readonly Erro LinkProprio = new(
        TipoErro.Conflito, "Link seu", "Este link é seu. Mande para quem você quer convidar.");

    public static readonly Erro JaEstaNaCampanha = new(
        TipoErro.Conflito, "Já está na campanha", "Você já joga nesta campanha.");
}

public interface ILinkDeConviteRepository
{
    Task<LinkDeConvite?> BuscarPorCodigoAsync(string codigo, CancellationToken cancellationToken);

    /// <summary>
    /// O link da campanha ou, sem campanha, o de amizade do usuário. Pode estar vencido.
    /// </summary>
    Task<LinkDeConvite?> BuscarDoAlvoAsync(Guid userId, Guid? campanhaId, CancellationToken cancellationToken);

    /// <summary>
    /// Grava o link. Devolve false se outro link do mesmo alvo entrou ao mesmo tempo (nada é gravado).
    /// </summary>
    Task<bool> AdicionarAsync(LinkDeConvite link, CancellationToken cancellationToken);

    void Remover(LinkDeConvite link);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}
