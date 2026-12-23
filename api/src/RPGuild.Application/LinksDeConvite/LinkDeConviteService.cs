using System.Security.Cryptography;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Contas;
using RPGuild.Application.Taberna;
using RPGuild.Application.Uploads;
using RPGuild.Domain.LinksDeConvite;
using RPGuild.Domain.Taberna;

namespace RPGuild.Application.LinksDeConvite;

/// <summary>
/// Links de convite de amizade (de qualquer usuário) e de campanha (só do mestre). Quem abre precisa ter conta e
/// confirmar; aí entra direto, sem aprovação.
/// </summary>
public sealed class LinkDeConviteService(
    ILinkDeConviteRepository links,
    AcessoACampanha acessos,
    ICampanhaRepository campanhas,
    IAmizadeRepository amizades,
    ConviteService convites,
    AmizadeService amizadeService,
    IIdentityService identity,
    IStorageService storage,
    TimeProvider relogio)
{
    // Sem os que se confundem (0/O, 1/l/I): dá para ditar o link.
    private const string Alfabeto = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

    /// <summary>
    /// O link ativo, ou null se não há ou se venceu.
    /// </summary>
    /// <param name="campanhaId">Null para o link de amizade do próprio usuário.</param>
    public async Task<Resultado<LinkAtivo>> VerAtivoAsync(Guid userId, Guid? campanhaId, CancellationToken cancellationToken)
    {
        if (await SemAcessoAsync(userId, campanhaId, cancellationToken) is { } erro)
        {
            return erro;
        }

        var link = await links.BuscarDoAlvoAsync(userId, campanhaId, cancellationToken);
        return new LinkAtivo(link is not null && link.EstaValido(relogio.GetUtcNow()) ? LinkDeConviteResponse.De(link) : null);
    }

    /// <summary>
    /// Gera um link novo, que vale a partir de agora. Se já havia um, ele para de funcionar.
    /// </summary>
    public async Task<Resultado<LinkDeConviteResponse>> GerarAsync(Guid userId, Guid? campanhaId, CancellationToken cancellationToken)
    {
        if (await SemAcessoAsync(userId, campanhaId, cancellationToken) is { } erro)
        {
            return erro;
        }

        var agora = relogio.GetUtcNow();
        var codigo = RandomNumberGenerator.GetString(Alfabeto, LinkDeConvite.CodigoTamanho);
        var link = await links.BuscarDoAlvoAsync(userId, campanhaId, cancellationToken);
        if (link is null)
        {
            link = LinkDeConvite.Criar(userId, campanhaId, codigo, agora);
            if (await links.AdicionarAsync(link, cancellationToken))
            {
                return LinkDeConviteResponse.De(link);
            }

            // Dois cliques ao mesmo tempo: o outro acabou de gravar, e o dele serve.
            var doOutro = await links.BuscarDoAlvoAsync(userId, campanhaId, cancellationToken);
            return doOutro is null ? ErrosDeLink.LinkInvalido : LinkDeConviteResponse.De(doOutro);
        }

        link.Trocar(codigo, agora);
        await links.SalvarAlteracoesAsync(cancellationToken);
        return LinkDeConviteResponse.De(link);
    }

    /// <summary>
    /// O link para de funcionar na hora. Sem link, não faz nada.
    /// </summary>
    public async Task<Resultado<Vazio>> DesativarAsync(Guid userId, Guid? campanhaId, CancellationToken cancellationToken)
    {
        if (await SemAcessoAsync(userId, campanhaId, cancellationToken) is { } erro)
        {
            return erro;
        }

        if (await links.BuscarDoAlvoAsync(userId, campanhaId, cancellationToken) is { } link)
        {
            links.Remover(link);
            await links.SalvarAlteracoesAsync(cancellationToken);
        }

        return Vazio.Valor;
    }

    /// <summary>
    /// O convite por trás do código, para qualquer usuário logado.
    /// </summary>
    public async Task<Resultado<ConviteDoLinkResponse>> AbrirAsync(Guid userId, string codigo, CancellationToken cancellationToken)
    {
        if (await ValidoAsync(codigo, cancellationToken) is not { } link)
        {
            return ErrosDeLink.LinkInvalido;
        }

        if (link.CampaignId is { } campanhaId)
        {
            return await DaCampanhaAsync(userId, link, campanhaId, cancellationToken);
        }

        if (await identity.BuscarPerfilAsync(link.UserId, cancellationToken) is not { } dono)
        {
            return ErrosDeLink.LinkInvalido;
        }

        var situacao = link.UserId == userId ? SituacoesDoLink.Proprio
            : await amizades.BuscarDoParAsync(link.UserId, userId, cancellationToken) is { Status: StatusDaAmizade.Aceita } ? SituacoesDoLink.JaEntrou
            : SituacoesDoLink.Aberto;
        return new ConviteDoLinkResponse(
            TiposDeLink.Amizade,
            situacao,
            new PessoaDaCampanhaResponse(dono.Id, dono.Nome, dono.Nick, Url(dono.AvatarPath)),
            Campanha: null,
            TotalDeJogadores: null,
            link.ExpiresAt);
    }

    /// <summary>
    /// O mínimo para a prévia do link, sem login: quem busca é o robô do WhatsApp, do Discord etc.
    /// </summary>
    public async Task<Resultado<PreviaDoLinkResponse>> PreviaAsync(string codigo, CancellationToken cancellationToken)
    {
        if (await ValidoAsync(codigo, cancellationToken) is not { } link)
        {
            return ErrosDeLink.LinkInvalido;
        }

        if (link.CampaignId is { } campanhaId)
        {
            return await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken) is { Campanha: var campanha, Mestre: var mestre }
                ? new PreviaDoLinkResponse(TiposDeLink.Campanha, mestre.Nome, campanha.Nome, Url(campanha.BannerPath ?? campanha.CapaPath))
                : ErrosDeLink.LinkInvalido;
        }

        return await identity.BuscarPerfilAsync(link.UserId, cancellationToken) is { } dono
            ? new PreviaDoLinkResponse(TiposDeLink.Amizade, dono.Nome, CampanhaNome: null, Url(dono.AvatarPath))
            : ErrosDeLink.LinkInvalido;
    }

    /// <summary>
    /// Confirma: vira amigo ou jogador na hora.
    /// </summary>
    public async Task<Resultado<Vazio>> AceitarAsync(Guid userId, string codigo, CancellationToken cancellationToken)
    {
        if (await ValidoAsync(codigo, cancellationToken) is not { } link)
        {
            return ErrosDeLink.LinkInvalido;
        }

        if (link.UserId == userId)
        {
            return ErrosDeLink.LinkProprio;
        }

        return link.CampaignId is { } campanhaId
            ? await convites.EntrarPeloLinkAsync(userId, campanhaId, cancellationToken)
            : await amizadeService.AceitarPeloLinkAsync(userId, link.UserId, cancellationToken);
    }

    private async Task<Resultado<ConviteDoLinkResponse>> DaCampanhaAsync(
        Guid userId, LinkDeConvite link, Guid campanhaId, CancellationToken cancellationToken)
    {
        if (await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken) is not { } guardada)
        {
            return ErrosDeLink.LinkInvalido;
        }

        var (campanha, mestre) = (guardada.Campanha, guardada.Mestre);
        var situacao = campanha.OwnerId == userId ? SituacoesDoLink.Proprio
            : guardada.Jogadores.Any(j => j.Pessoa.Id == userId) ? SituacoesDoLink.JaEntrou
            : SituacoesDoLink.Aberto;
        return new ConviteDoLinkResponse(
            TiposDeLink.Campanha,
            situacao,
            new PessoaDaCampanhaResponse(mestre.Id, mestre.Nome, mestre.Nick, Url(mestre.AvatarPath)),
            new CampanhaDoCardResponse(
                campanha.Id,
                campanha.Nome,
                campanha.Descricao,
                new SistemaDaCampanhaResponse(guardada.Sistema.Slug, guardada.Sistema.Nome),
                Url(campanha.CapaPath),
                Url(campanha.BannerPath)),
            guardada.Jogadores.Count,
            link.ExpiresAt);
    }

    private async Task<LinkDeConvite?> ValidoAsync(string codigo, CancellationToken cancellationToken) =>
        await links.BuscarPorCodigoAsync(codigo, cancellationToken) is { } link && link.EstaValido(relogio.GetUtcNow()) ? link : null;

    // O link de amizade é sempre o do próprio usuário; o da campanha, só do mestre.
    private async Task<Erro?> SemAcessoAsync(Guid userId, Guid? campanhaId, CancellationToken cancellationToken) =>
        campanhaId is { } id ? (await acessos.DeMestreAsync(userId, id, cancellationToken)).Erro : null;

    private string? Url(string? path) => path is null ? null : storage.ObterUrlPublica(path);
}

/// <param name="Link">Null sem link ativo.</param>
public sealed record LinkAtivo(LinkDeConviteResponse? Link);
