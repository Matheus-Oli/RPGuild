using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Comum;

namespace RPGuild.Application.Fichas;

/// <summary>
/// Fabula Ultima, efeitos automáticos (passos D e E, 21/12/2026): um efeito que outra criatura causa nesta ficha.
/// </summary>
public sealed partial class FichaService
{
    /// <summary>
    /// Qualquer membro da campanha manda um efeito para uma ficha de Fabula Ultima dela (de jogador ou NPC). O efeito entra
    /// em <c>data.incomingEffects</c> (até 20) e o dono aplica ou recusa na ficha. Ninguém escreve direto nos números de
    /// outra pessoa.
    /// </summary>
    public async Task<Resultado<Vazio>> ReceberEfeitoAsync(
        Guid userId, Guid fichaId, EfeitoRecebidoRequest request, CancellationToken cancellationToken)
    {
        if (!EfeitosRecebidos.Valida(request))
        {
            return ErrosDeFicha.EfeitoInvalido;
        }

        Erro? erro = null;
        FichaGuardada? guardada = null;
        JsonElement patch = default;
        await transacao.ExecutarAsync(
            async () =>
            {
                guardada = await fichas.BuscarParaAlterarAsync(fichaId, cancellationToken);
                if (guardada is null || !(await acessos.DeMembroAsync(userId, guardada.Ficha.CampaignId, cancellationToken)).Sucesso)
                {
                    erro = ErrosDeFicha.FichaNaoEncontrada;
                    return;
                }

                var ficha = guardada.Ficha;
                var dados = JsonNode.Parse(ficha.Dados)!.AsObject();
                var recebidos = dados["incomingEffects"] as JsonArray ?? [];
                if (dados["system"]?.GetValue<string>() != "fu" || recebidos.Count >= EfeitosRecebidos.Maximo)
                {
                    erro = ErrosDeFicha.FichaNaoAceitaEfeito;
                    return;
                }

                recebidos.Add(EfeitosRecebidos.ParaAFicha(request, Guid.NewGuid()));
                dados["incomingEffects"] = recebidos;
                if (RegrasDeFicha.Tamanho(dados) + RegrasDeFicha.Tamanho(JsonNode.Parse(ficha.Anotacoes)!.AsObject()) > RegrasDeFicha.DadosTamanhoMaximo)
                {
                    erro = ErrosDeFicha.DadosGrandesDemais;
                    return;
                }

                ficha.Atualizar(ficha.Nome, ficha.RetratoPath, dados.ToJsonString(RegrasDeFicha.Json), ficha.Anotacoes, relogio.GetUtcNow());
                await fichas.SalvarAlteracoesAsync(cancellationToken);
                var corpo = new JsonObject { ["data"] = new JsonObject { ["incomingEffects"] = recebidos.DeepClone() } };
                patch = JsonDocument.Parse(corpo.ToJsonString(RegrasDeFicha.Json)).RootElement.Clone();
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.FichaAtualizadaAsync(guardada!.Ficha, guardada.MestreId, patch, cancellationToken);
        return Vazio.Valor;
    }
}
