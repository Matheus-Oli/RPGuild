using RPGuild.Application.Campanhas;
using RPGuild.Application.Notificacoes;

namespace RPGuild.Application.Voz;

/// <summary>
/// Fila dos avisos de chamada aberta: quem entra não espera por eles.
/// </summary>
public interface IFilaDeAvisosDaChamada
{
    void EnfileirarChamada(Guid campanhaId, Guid quemAbriu);
}

/// <summary>
/// Conta ao grupo que alguém abriu a chamada: no sininho e nos aparelhos em que a pessoa ligou os avisos. Roda alguns
/// segundos depois, então quem abriu sem querer e saiu não avisa ninguém. Quando a chamada acaba, o aviso some.
/// </summary>
public sealed class AvisosDaChamada(
    SalasDeVoz salas,
    ICampanhaRepository campanhas,
    INotificacaoRepository notificacoes,
    INotificador notificador,
    EventosDoSininho sininho,
    IAssinaturaDePushRepository assinaturas,
    IEnvioDePush push,
    TimeProvider relogio)
{
    public async Task AvisarAsync(Guid campanhaId, Guid quemAbriu, CancellationToken cancellationToken)
    {
        if (await campanhas.BuscarComPessoasAsync(campanhaId, cancellationToken) is not { } campanha)
        {
            return;
        }

        List<PessoaGuardada> membros = [campanha.Mestre, .. campanha.Jogadores.Select(j => j.Pessoa)];
        var dentro = salas.Participantes(campanhaId).Select(p => p.UserId).ToHashSet();
        var autor = membros.Find(m => m.Id == quemAbriu);
        List<Guid> fora = [.. membros.Select(m => m.Id).Where(id => id != quemAbriu && !dentro.Contains(id))];
        if (autor is null || fora.Count == 0 || !salas.PodeAvisar(campanhaId))
        {
            return;
        }

        var nome = campanha.Campanha.Nome;
        foreach (var userId in fora)
        {
            await notificador.NotificarAsync(
                userId, new ChamadaAberta(campanhaId, nome, autor.Id, autor.Nome, autor.Nick), cancellationToken);
        }

        var aparelhos = await assinaturas.ListarAsync(fora, cancellationToken);
        if (aparelhos.Count > 0)
        {
            var aviso = new AvisoNoAparelho(nome, $"{autor.Nome} abriu a chamada de voz", $"/campanhas/{campanhaId}#sec-chat", campanhaId);
            var mortas = await push.EnviarAsync(aparelhos, aviso, cancellationToken);
            await assinaturas.ApagarAsync(mortas, cancellationToken);
        }

        // A chamada pode ter acabado enquanto os avisos saíam.
        if (salas.Participantes(campanhaId).Count == 0)
        {
            await LimparAsync(campanhaId, cancellationToken);
        }
    }

    public async Task LimparAsync(Guid campanhaId, CancellationToken cancellationToken)
    {
        var avisos = await notificacoes.NaoLidasDaChamadaAsync(campanhaId, cancellationToken);
        if (avisos.Count == 0)
        {
            return;
        }

        foreach (var aviso in avisos)
        {
            _ = aviso.MarcarComoLida(relogio.GetUtcNow());
        }

        await notificacoes.SalvarAlteracoesAsync(cancellationToken);
        foreach (var aviso in avisos)
        {
            await sininho.LidaAsync(aviso.UserId, aviso.Id, cancellationToken);
        }
    }
}
