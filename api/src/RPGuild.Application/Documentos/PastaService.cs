using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

/// <summary>
/// Pastas de documentos: cada usuário tem as dele, com no máximo dois níveis. Só o dono cria, renomeia e exclui; o
/// mestre vê (403 ao tentar mexer), os outros jogadores nem ficam sabendo (404).
/// </summary>
public sealed class PastaService(
    IDocumentoRepository documentos,
    AcessoACampanha acessos,
    ImagensDosDocumentos imagens,
    ITransacao transacao,
    TimeProvider relogio)
{
    /// <summary>
    /// Na raiz ou dentro de uma pasta da raiz do próprio usuário; vai para o fim do nível.
    /// </summary>
    public async Task<Resultado<PastaResponse>> CriarAsync(
        Guid userId, Guid campanhaId, CriarPastaRequest request, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, campanhaId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        Erro? erro = null;
        Pasta? pasta = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                var mae = await AcessoAosDocumentos.PastaDoDonoAsync(documentos, request.ParentId, campanhaId, userId, cancellationToken);
                erro = !mae.Sucesso ? mae.Erro : mae.Valor?.ParentId is not null ? ErrosDeDocumento.NiveisDePastas : null;
                if (erro is not null)
                {
                    return;
                }

                await documentos.TravarArvoreAsync(campanhaId, userId, cancellationToken);
                var posicao = await documentos.ProximaPosicaoAsync(campanhaId, userId, request.ParentId, cancellationToken);
                pasta = Pasta.Criar(campanhaId, userId, request.ParentId, request.Nome.Trim(), posicao, relogio.GetUtcNow());
                await documentos.AdicionarAsync(pasta, cancellationToken);
                await documentos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        return Resposta(pasta!);
    }

    public async Task<Resultado<PastaResponse>> RenomearAsync(
        Guid userId, Guid pastaId, RenomearPastaRequest request, CancellationToken cancellationToken)
    {
        var pasta = await documentos.BuscarPastaAsync(pastaId, cancellationToken);
        if (pasta is null)
        {
            return ErrosDeDocumento.PastaNaoEncontrada;
        }

        if (await ErroDeAlteracaoAsync(pasta, userId, cancellationToken) is { } erro)
        {
            return erro;
        }

        pasta.Renomear(request.Nome.Trim(), relogio.GetUtcNow());
        await documentos.SalvarAlteracoesAsync(cancellationToken);
        return Resposta(pasta);
    }

    /// <summary>
    /// Apaga a pasta com tudo dentro (subpastas e documentos, em cascata). As imagens desses documentos são apagadas do
    /// storage depois do commit, se nenhum outro documento usa.
    /// </summary>
    public async Task<Resultado<Vazio>> ExcluirAsync(Guid userId, Guid pastaId, CancellationToken cancellationToken)
    {
        var pasta = await documentos.BuscarPastaAsync(pastaId, cancellationToken);
        if (pasta is null)
        {
            return ErrosDeDocumento.PastaNaoEncontrada;
        }

        if (await ErroDeAlteracaoAsync(pasta, userId, cancellationToken) is { } erro)
        {
            return erro;
        }

        var paths = new HashSet<string>();
        await transacao.ExecutarAsync(
            async () =>
            {
                await documentos.TravarArvoreAsync(pasta.CampaignId, pasta.OwnerId, cancellationToken);
                foreach (var conteudo in await documentos.ConteudosDaPastaAsync(pasta.Id, cancellationToken))
                {
                    paths.UnionWith(imagens.Paths(conteudo));
                }

                documentos.Remover(pasta);
                await documentos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        await imagens.ApagarSemUsoAsync(paths, cancellationToken);
        return Vazio.Valor;
    }

    private async Task<Erro?> ErroDeAlteracaoAsync(Pasta pasta, Guid userId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, pasta.CampaignId, cancellationToken);
        return acesso.Sucesso
            ? AcessoAosDocumentos.ErroDeAlteracao(pasta, userId, acesso.Valor!.OwnerId)
            : ErrosDeDocumento.PastaNaoEncontrada;
    }

    private static PastaResponse Resposta(Pasta pasta) => new(pasta.Id, pasta.Nome, pasta.ParentId);
}
