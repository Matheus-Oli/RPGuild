using System.Text.Json;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.ItensDaCampanha;

namespace RPGuild.Application.ItensDaCampanha;

/// <summary>
/// Os itens que o mestre deixa disponíveis na campanha de D&amp;D 2024. Todos da campanha leem; só o mestre cria, edita e
/// apaga. O jogador copia o item para a própria ficha pelo front (é a ficha dele). Cada mudança empurra o
/// CampaignItemsChanged.
/// </summary>
public sealed class ItensDaCampanhaService(
    IItensDaCampanhaRepository itens,
    AcessoACampanha acessos,
    EventosDosItensDaCampanha eventos,
    TimeProvider relogio)
{
    public async Task<Resultado<List<ItemDaCampanhaResponse>>> ListarAsync(
        Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return (await itens.ListarAsync(campanhaId, cancellationToken)).Select(Resposta).ToList();
    }

    public async Task<Resultado<ItemDaCampanhaResponse>> CriarAsync(
        Guid userId, Guid campanhaId, SalvarItemDaCampanhaRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (RegrasDosItensDaCampanha.ProblemaNosDados(request.Dados!.Value) is { } problema)
        {
            return ErrosDosItensDaCampanha.Invalido(problema);
        }

        if (await itens.ContarAsync(campanhaId, cancellationToken) >= RegrasDosItensDaCampanha.MaximoNaCampanha)
        {
            return ErrosDosItensDaCampanha.ItensDemais;
        }

        var item = ItemDaCampanha.Criar(campanhaId, request.Nome!.Trim(), request.Dados!.Value.GetRawText(), relogio.GetUtcNow());
        await itens.AdicionarAsync(item, cancellationToken);
        await itens.SalvarAlteracoesAsync(cancellationToken);
        await eventos.MudouAsync(campanhaId, item.Id, "created", cancellationToken);
        return Resposta(item);
    }

    public async Task<Resultado<ItemDaCampanhaResponse>> EditarAsync(
        Guid userId, Guid campanhaId, Guid itemId, SalvarItemDaCampanhaRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        if (RegrasDosItensDaCampanha.ProblemaNosDados(request.Dados!.Value) is { } problema)
        {
            return ErrosDosItensDaCampanha.Invalido(problema);
        }

        var item = await itens.BuscarAsync(campanhaId, itemId, cancellationToken);
        if (item is null)
        {
            return ErrosDosItensDaCampanha.ItemNaoEncontrado;
        }

        item.Editar(request.Nome!.Trim(), request.Dados!.Value.GetRawText(), relogio.GetUtcNow());
        await itens.SalvarAlteracoesAsync(cancellationToken);
        await eventos.MudouAsync(campanhaId, item.Id, "updated", cancellationToken);
        return Resposta(item);
    }

    public async Task<Resultado<Vazio>> ApagarAsync(Guid userId, Guid campanhaId, Guid itemId, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var item = await itens.BuscarAsync(campanhaId, itemId, cancellationToken);
        if (item is null)
        {
            return ErrosDosItensDaCampanha.ItemNaoEncontrado;
        }

        itens.Remover(item);
        await itens.SalvarAlteracoesAsync(cancellationToken);
        await eventos.MudouAsync(campanhaId, itemId, "deleted", cancellationToken);
        return Vazio.Valor;
    }

    private static Resultado<Campanha> Conferir(Resultado<Campanha> acesso) =>
        acesso.Sucesso && acesso.Valor!.SystemId != RegrasDosItensDaCampanha.SistemaDnd2024 ? ErrosDosItensDaCampanha.SoNoDnd : acesso;

    private static ItemDaCampanhaResponse Resposta(ItemDaCampanha i)
    {
        using var dados = JsonDocument.Parse(i.Payload);
        return new(i.Id, i.Nome, dados.RootElement.Clone(), i.UpdatedAt);
    }
}
