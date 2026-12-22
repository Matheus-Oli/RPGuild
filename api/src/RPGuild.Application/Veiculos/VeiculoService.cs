using System.Text.Json;
using System.Text.Json.Nodes;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;
using RPGuild.Application.Fichas;
using RPGuild.Domain.Campanhas;
using RPGuild.Domain.Veiculos;

namespace RPGuild.Application.Veiculos;

/// <summary>
/// O Veículo de Grupo da campanha de Fabula Ultima (Atlas Techno Fantasy, passo 17). Todos da campanha leem, criam e
/// editam a ficha (colaborativamente, como pede o livro); só o mestre apaga, atualiza o nível no porto e liga o modo
/// veículo. Na batalha, cada dono de ficha declara o papel dela e qualquer jogador mexe nos números do veículo. Cada
/// mudança empurra o VehiclesChanged.
/// </summary>
public sealed class VeiculoService(
    IVeiculoRepository veiculos,
    IFichaRepository fichas,
    AcessoACampanha acessos,
    EventosDeVeiculos eventos,
    ITransacao transacao,
    TimeProvider relogio)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public async Task<Resultado<List<VeiculoResponse>>> ListarAsync(Guid userId, Guid campanhaId, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return (await veiculos.ListarAsync(campanhaId, cancellationToken)).Select(Resposta).ToList();
    }

    public async Task<Resultado<VeiculoResponse>> CriarAsync(
        Guid userId, Guid campanhaId, SalvarVeiculoRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var problema = RegrasDeVeiculos.ProblemaNosDados(request.Dados!.Value);
        if (problema is not null)
        {
            return ErrosDeVeiculos.Invalido(problema);
        }

        if (await veiculos.ContarAsync(campanhaId, cancellationToken) >= RegrasDeVeiculos.MaximoPorCampanha)
        {
            return ErrosDeVeiculos.VeiculosDemais;
        }

        // O veículo nasce com o nível do personagem mais alto do grupo (p. 66).
        var dados = JsonNode.Parse(request.Dados!.Value.GetRawText())!.AsObject();
        dados["level"] = await NivelDoGrupoAsync(acesso.Valor!, cancellationToken);
        var veiculo = VeiculoDoGrupo.Criar(campanhaId, request.Nome!.Trim(), dados.ToJsonString(Json), relogio.GetUtcNow());
        await veiculos.AdicionarAsync(veiculo, cancellationToken);
        await veiculos.SalvarAlteracoesAsync(cancellationToken);
        await eventos.VeiculoAsync(campanhaId, veiculo.Id, AcoesNoVeiculo.Criado, cancellationToken);
        return Resposta(veiculo);
    }

    public async Task<Resultado<VeiculoResponse>> EditarAsync(
        Guid userId, Guid campanhaId, Guid veiculoId, SalvarVeiculoRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var problema = RegrasDeVeiculos.ProblemaNosDados(request.Dados!.Value);
        if (problema is not null)
        {
            return ErrosDeVeiculos.Invalido(problema);
        }

        Erro? erro = null;
        VeiculoDoGrupo? veiculo = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                veiculo = await veiculos.BuscarParaAlterarAsync(campanhaId, veiculoId, cancellationToken);
                if (veiculo is null)
                {
                    erro = ErrosDeVeiculos.VeiculoNaoEncontrado;
                    return;
                }

                // O nível só muda no porto: a edição mantém o que está guardado.
                var guardado = JsonNode.Parse(veiculo.Dados)!.AsObject();
                var novo = JsonNode.Parse(request.Dados!.Value.GetRawText())!.AsObject();
                novo["level"] = RegrasDeVeiculos.NivelDosDados(guardado);
                veiculo.Editar(request.Nome!.Trim(), novo.ToJsonString(Json), relogio.GetUtcNow());
                await veiculos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.VeiculoAsync(campanhaId, veiculoId, AcoesNoVeiculo.Alterado, cancellationToken);
        return Resposta(veiculo!);
    }

    /// <summary>
    /// "Atualizar no porto" (só o mestre): o nível do veículo passa a ser o do personagem mais alto do grupo.
    /// </summary>
    public async Task<Resultado<VeiculoResponse>> AtualizarNoPortoAsync(
        Guid userId, Guid campanhaId, Guid veiculoId, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var nivel = await NivelDoGrupoAsync(acesso.Valor!, cancellationToken);
        Erro? erro = null;
        VeiculoDoGrupo? veiculo = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                veiculo = await veiculos.BuscarParaAlterarAsync(campanhaId, veiculoId, cancellationToken);
                if (veiculo is null)
                {
                    erro = ErrosDeVeiculos.VeiculoNaoEncontrado;
                    return;
                }

                var dados = JsonNode.Parse(veiculo.Dados)!.AsObject();
                dados["level"] = nivel;
                veiculo.MudarDados(dados.ToJsonString(Json), relogio.GetUtcNow());
                await veiculos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.VeiculoAsync(campanhaId, veiculoId, AcoesNoVeiculo.Alterado, cancellationToken);
        return Resposta(veiculo!);
    }

    public async Task<Resultado<Vazio>> ApagarAsync(Guid userId, Guid campanhaId, Guid veiculoId, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var achou = false;
        await transacao.ExecutarAsync(
            async () =>
            {
                var veiculo = await veiculos.BuscarParaAlterarAsync(campanhaId, veiculoId, cancellationToken);
                if (veiculo is null)
                {
                    return;
                }

                achou = true;
                veiculos.Remover(veiculo);
                await veiculos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (!achou)
        {
            return ErrosDeVeiculos.VeiculoNaoEncontrado;
        }

        await eventos.VeiculoAsync(campanhaId, veiculoId, AcoesNoVeiculo.Excluido, cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Liga (começa do zero: sem tripulação, PV e PM cheios, sem condições) ou desliga o modo veículo (só o mestre).
    /// </summary>
    public async Task<Resultado<VeiculoResponse>> MudarModoAsync(
        Guid userId, Guid campanhaId, Guid veiculoId, ModoDoVeiculoRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMestreAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return await MudarBatalhaAsync(
            campanhaId,
            veiculoId,
            batalha =>
            {
                var novo = JsonNode.Parse(VeiculoDoGrupo.BatalhaVazia)!.AsObject();
                novo["active"] = request.Ativo!.Value;
                return (novo, null);
            },
            cancellationToken);
    }

    /// <summary>
    /// Declara o papel de uma ficha na batalha: o dono dela (ou o mestre) escolhe tripulante, individual ou sair.
    /// </summary>
    public async Task<Resultado<VeiculoResponse>> DeclararPapelAsync(
        Guid userId, Guid campanhaId, Guid veiculoId, TripulacaoRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        var ficha = await fichas.BuscarAsync(request.FichaId!.Value, cancellationToken);
        if (ficha is null || ficha.Ficha.CampaignId != campanhaId || ficha.Ficha.OwnerId == ficha.MestreId)
        {
            return ErrosDeVeiculos.FichaNaoEncontrada;
        }

        if (ficha.Ficha.OwnerId != userId && acesso.Valor!.OwnerId != userId)
        {
            return ErrosDeVeiculos.SoODono;
        }

        var chave = request.FichaId!.Value.ToString();
        return await MudarBatalhaAsync(
            campanhaId,
            veiculoId,
            batalha =>
            {
                if (batalha["active"]?.GetValue<bool>() != true)
                {
                    return (null, ErrosDeVeiculos.ForaDoModoVeiculo);
                }

                var equipe = batalha["crew"] as JsonObject ?? new JsonObject();
                if (string.IsNullOrEmpty(request.Papel))
                {
                    equipe.Remove(chave);
                }
                else
                {
                    equipe[chave] = request.Papel;
                }

                batalha["crew"] = equipe;
                return (batalha, null);
            },
            cancellationToken);
    }

    /// <summary>
    /// Os números de agora do veículo (PV, PM, condições, rendição): qualquer membro da campanha, com o modo ligado.
    /// </summary>
    public async Task<Resultado<VeiculoResponse>> MudarEstadoAsync(
        Guid userId, Guid campanhaId, Guid veiculoId, EstadoDoVeiculoRequest request, CancellationToken cancellationToken)
    {
        var acesso = Conferir(await acessos.DeMembroAsync(userId, campanhaId, cancellationToken));
        if (!acesso.Sucesso)
        {
            return acesso.Erro!;
        }

        return await MudarBatalhaAsync(
            campanhaId,
            veiculoId,
            batalha =>
            {
                if (batalha["active"]?.GetValue<bool>() != true)
                {
                    return (null, ErrosDeVeiculos.ForaDoModoVeiculo);
                }

                var problema = RegrasDeVeiculos.MesclarEstado(batalha, request.Estado!.Value);
                return problema is null ? (batalha, null) : (null, ErrosDeVeiculos.Invalido(problema));
            },
            cancellationToken);
    }

    // O veículo travado durante a mudança; `mudar` devolve a batalha nova ou o erro.
    private async Task<Resultado<VeiculoResponse>> MudarBatalhaAsync(
        Guid campanhaId,
        Guid veiculoId,
        Func<JsonObject, (JsonObject? Nova, Erro? Erro)> mudar,
        CancellationToken cancellationToken)
    {
        Erro? erro = null;
        VeiculoDoGrupo? veiculo = null;
        await transacao.ExecutarAsync(
            async () =>
            {
                veiculo = await veiculos.BuscarParaAlterarAsync(campanhaId, veiculoId, cancellationToken);
                if (veiculo is null)
                {
                    erro = ErrosDeVeiculos.VeiculoNaoEncontrado;
                    return;
                }

                var (nova, falha) = mudar(JsonNode.Parse(veiculo.Batalha)!.AsObject());
                if (falha is not null)
                {
                    erro = falha;
                    return;
                }

                var texto = nova!.ToJsonString(Json);
                if (texto.Length > VeiculoDoGrupo.BatalhaTamanhoMaximo)
                {
                    erro = ErrosDeVeiculos.Invalido("O estado da batalha passa de 4 KB.");
                    return;
                }

                veiculo.MudarBatalha(texto, relogio.GetUtcNow());
                await veiculos.SalvarAlteracoesAsync(cancellationToken);
            },
            cancellationToken);

        if (erro is not null)
        {
            return erro;
        }

        await eventos.VeiculoAsync(campanhaId, veiculoId, AcoesNoVeiculo.Batalha, cancellationToken);
        return Resposta(veiculo!);
    }

    private async Task<int> NivelDoGrupoAsync(Campanha campanha, CancellationToken cancellationToken) =>
        RegrasDeVeiculos.NivelDoGrupo(await fichas.DadosDosJogadoresAsync(campanha.Id, campanha.OwnerId, cancellationToken));

    internal static Resultado<Campanha> Conferir(Resultado<Campanha> acesso) =>
        acesso.Sucesso && acesso.Valor!.SystemId != RegrasDeVeiculos.SistemaFabulaUltima ? ErrosDeVeiculos.SoNoFabulaUltima : acesso;

    private static VeiculoResponse Resposta(VeiculoDoGrupo v) =>
        new(
            v.Id,
            v.Nome,
            JsonDocument.Parse(v.Dados).RootElement.Clone(),
            JsonDocument.Parse(v.Batalha).RootElement.Clone(),
            v.UpdatedAt);
}
