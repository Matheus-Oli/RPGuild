using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Domain.Documentos;

namespace RPGuild.Application.Documentos;

/// <summary>
/// Pastas de documentos: cada usuário tem as dele, com no máximo dois níveis. Só o dono cria, renomeia e exclui; o
/// mestre vê (403 ao tentar mexer), os outros jogadores nem ficam sabendo (404). Depois de gravar, o dono e o mestre
/// recebem o DocumentChanged da pasta.
/// </summary>
public sealed class PastaService(
    IDocumentoRepository documentos,
    AcessoACampanha acessos,
    ImagensDosDocumentos imagens,
    EventosDosDocumentos eventos,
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

        await eventos.PastaAsync(pasta!, acesso.Valor!.OwnerId, AcoesNoDocumento.Criado, cancellationToken);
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

        var mestre = await MestreParaAlterarAsync(pasta, userId, cancellationToken);
        if (!mestre.Sucesso)
        {
            return mestre.Erro!;
        }

        pasta.Renomear(request.Nome.Trim(), relogio.GetUtcNow());
        await documentos.SalvarAlteracoesAsync(cancellationToken);
        await eventos.PastaAsync(pasta, mestre.Valor, AcoesNoDocumento.Alterado, cancellationToken);
        return Resposta(pasta);
    }

    /// <summary>
    /// Apaga a pasta com tudo dentro (subpastas e documentos, em cascata). As imagens desses documentos são apagadas do
    /// storage depois do commit, se nenhum outro documento usa. Além do evento da pasta, cada documento público ou
    /// compartilhado que estava dentro sai com um DocumentChanged "deleted" para quem o via (os outros jogadores não veem
    /// a pasta).
    /// </summary>
    public async Task<Resultado<Vazio>> ExcluirAsync(Guid userId, Guid pastaId, CancellationToken cancellationToken)
    {
        var pasta = await documentos.BuscarPastaAsync(pastaId, cancellationToken);
        if (pasta is null)
        {
            return ErrosDeDocumento.PastaNaoEncontrada;
        }

        var mestre = await MestreParaAlterarAsync(pasta, userId, cancellationToken);
        if (!mestre.Sucesso)
        {
            return mestre.Erro!;
        }

        var paths = new HashSet<string>();
        IReadOnlyList<DocumentoApagado> apagados = [];
        await transacao.ExecutarAsync(
            async () =>
            {
                await documentos.TravarArvoreAsync(pasta.CampaignId, pasta.OwnerId, cancellationToken);
                apagados = await documentos.DocumentosDaPastaAsync(pasta.Id, cancellationToken);
                foreach (var apagado in apagados)
                {
                    paths.UnionWith(imagens.Paths(apagado.Conteudo));
                }

                documentos.Remover(pasta);
                await documentos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        await imagens.ApagarSemUsoAsync(paths, cancellationToken);
        await eventos.PastaAsync(pasta, mestre.Valor, AcoesNoDocumento.Excluido, cancellationToken);
        foreach (var visto in apagados.Where(d => d.Publico || d.VisivelPara.Count > 0))
        {
            await eventos.DocumentoAsync(
                pasta.CampaignId, visto.OwnerId, visto.Id, visto.Publico, visto.VisivelPara, mestre.Valor, AcoesNoDocumento.Excluido, cancellationToken);
        }

        return Vazio.Valor;
    }

    // O mestre da campanha se quem pede é o dono; senão, o erro de quem vê (403) ou de quem não vê (404).
    private async Task<Resultado<Guid>> MestreParaAlterarAsync(Pasta pasta, Guid userId, CancellationToken cancellationToken)
    {
        var acesso = await acessos.DeMembroAsync(userId, pasta.CampaignId, cancellationToken);
        if (!acesso.Sucesso)
        {
            return ErrosDeDocumento.PastaNaoEncontrada;
        }

        if (AcessoAosDocumentos.ErroDeAlteracao(pasta, userId, acesso.Valor!.OwnerId) is { } erro)
        {
            return erro;
        }

        return acesso.Valor.OwnerId;
    }

    private static PastaResponse Resposta(Pasta pasta) => new(pasta.Id, pasta.Nome, pasta.ParentId);
}
