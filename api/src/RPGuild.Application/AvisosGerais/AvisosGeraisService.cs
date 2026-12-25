using System.Text.Json.Serialization;
using FluentValidation;
using Microsoft.Extensions.Logging;
using RPGuild.Application.Comum;
using RPGuild.Application.Moderacao;
using RPGuild.Application.Notificacoes;
using RPGuild.Domain.AvisosGerais;
using RPGuild.Domain.Moderacao;

namespace RPGuild.Application.AvisosGerais;

/// <param name="PublicarEm">Null: agora. Num aviso que já saiu, não muda nada.</param>
public sealed record AvisoGeralRequest(
    [property: JsonPropertyName("title")] string? Titulo,
    [property: JsonPropertyName("text")] string? Texto,
    [property: JsonPropertyName("publishAt")] DateTimeOffset? PublicarEm);

/// <summary>
/// O aviso como todo mundo vê.
/// </summary>
public sealed record AvisoGeralResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("title")] string Titulo,
    [property: JsonPropertyName("text")] string Texto,
    [property: JsonPropertyName("publishedAt")] DateTimeOffset PublicadoEm);

/// <param name="Leram">Quantas pessoas fecharam o pop-up.</param>
/// <param name="Total">Quantas contas havia quando ele saiu e ainda existem.</param>
public sealed record AvisoDaAdministracaoResponse(
    [property: JsonPropertyName("id")] Guid Id,
    [property: JsonPropertyName("title")] string Titulo,
    [property: JsonPropertyName("text")] string Texto,
    [property: JsonPropertyName("publishAt")] DateTimeOffset PublicarEm,
    [property: JsonPropertyName("publishedAt")] DateTimeOffset? PublicadoEm,
    [property: JsonPropertyName("removedAt")] DateTimeOffset? RetiradoEm,
    [property: JsonPropertyName("reads")] int Leram,
    [property: JsonPropertyName("audience")] int Total);

public sealed record PaginaDeAvisosResponse(
    [property: JsonPropertyName("items")] IReadOnlyList<AvisoDaAdministracaoResponse> Itens,
    [property: JsonPropertyName("hasMore")] bool TemMais);

public sealed record AvisoComContagem(AvisoGeral Aviso, int Leram, int Total);

public static class ErrosDosAvisosGerais
{
    public static readonly Erro NaoEncontrado = new(
        TipoErro.NaoEncontrado, "Aviso não encontrado", "O aviso foi retirado, ou o link está errado.");
}

public sealed class AvisoGeralRequestValidator : AbstractValidator<AvisoGeralRequest>
{
    public AvisoGeralRequestValidator()
    {
        RuleFor(r => r.Titulo)
            .Must(t => !string.IsNullOrWhiteSpace(t)).WithMessage("Escreva o título.")
            .MaximumLength(AvisoGeral.TituloTamanhoMaximo).WithMessage($"Escreva até {AvisoGeral.TituloTamanhoMaximo} caracteres.");
        RuleFor(r => r.Texto)
            .Must(t => !string.IsNullOrWhiteSpace(t)).WithMessage("Escreva o aviso.")
            .MaximumLength(AvisoGeral.TextoTamanhoMaximo).WithMessage($"Escreva até {AvisoGeral.TextoTamanhoMaximo} caracteres.");
    }
}

public interface IAvisoGeralRepository
{
    /// <summary>
    /// Do mais novo ao mais antigo, com quantas pessoas leram.
    /// </summary>
    Task<IReadOnlyList<AvisoComContagem>> ListarAsync(int pular, int limite, CancellationToken cancellationToken);

    /// <summary>
    /// Os que esta pessoa ainda não fechou, do mais antigo ao mais novo: no ar, publicados depois de <paramref name="desde"/>
    /// e depois de a conta dela existir.
    /// </summary>
    Task<IReadOnlyList<AvisoGeral>> PendentesAsync(Guid userId, DateTimeOffset desde, CancellationToken cancellationToken);

    /// <summary>
    /// O aviso rastreado, ou null.
    /// </summary>
    Task<AvisoGeral?> BuscarAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Os agendados cuja hora chegou.
    /// </summary>
    Task<IReadOnlyList<Guid>> VencidosAsync(DateTimeOffset agora, CancellationToken cancellationToken);

    /// <summary>
    /// Marca como publicado só se ainda não estava nem foi retirado. Devolve se marcou.
    /// </summary>
    Task<bool> MarcarPublicadoAsync(Guid id, DateTimeOffset agora, CancellationToken cancellationToken);

    /// <summary>
    /// Põe o aviso no sininho de todas as contas.
    /// </summary>
    Task NotificarTodosAsync(AvisoGeralPublicado aviso, DateTimeOffset agora, CancellationToken cancellationToken);

    /// <summary>
    /// Troca o título nos sininhos.
    /// </summary>
    Task RenomearNotificacoesAsync(Guid id, string titulo, CancellationToken cancellationToken);

    Task ApagarNotificacoesAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Grava que a pessoa fechou o pop-up e marca o sininho dela como lido. Sem erro se já estava.
    /// </summary>
    Task MarcarLidoAsync(LeituraDoAviso leitura, CancellationToken cancellationToken);

    void Adicionar(AvisoGeral aviso);

    void Remover(AvisoGeral aviso);

    Task SalvarAlteracoesAsync(CancellationToken cancellationToken);
}

/// <summary>
/// Porta para avisar todas as abas abertas do site de que os avisos gerais mudaram (SignalR, na Api).
/// </summary>
public interface IAvisosGeraisTempoReal
{
    Task MudaramAsync(CancellationToken cancellationToken);
}

/// <summary>
/// Os avisos da administração para todas as contas: publicar na hora ou agendar, editar, retirar, e o pop-up de cada pessoa.
/// </summary>
public sealed class AvisosGeraisService(
    IAvisoGeralRepository avisos,
    IModeracaoRepository moderacao,
    IAvisosGeraisTempoReal tempoReal,
    INotificacaoRepository notificacoes,
    INotificacoesTempoReal sininho,
    ITransacao transacao,
    TimeProvider relogio,
    ILogger<AvisosGeraisService> logger)
{
    public async Task<PaginaDeAvisosResponse> ListarAsync(int pagina, CancellationToken cancellationToken)
    {
        var pular = (Math.Clamp(pagina, 1, RegrasDaModeracao.MaximoDePaginas) - 1) * RegrasDaModeracao.PorPagina;
        var lista = await avisos.ListarAsync(pular, RegrasDaModeracao.PorPagina + 1, cancellationToken);
        return new PaginaDeAvisosResponse(
            [
                .. lista.Take(RegrasDaModeracao.PorPagina).Select(a => new AvisoDaAdministracaoResponse(
                    a.Aviso.Id, a.Aviso.Titulo, a.Aviso.Texto, a.Aviso.PublicarEm, a.Aviso.PublicadoEm, a.Aviso.RetiradoEm, a.Leram, a.Total)),
            ],
            lista.Count > RegrasDaModeracao.PorPagina);
    }

    /// <summary>
    /// Sem hora, ou com uma que já passou, sai na hora.
    /// </summary>
    public async Task CriarAsync(Guid adminId, AvisoGeralRequest request, CancellationToken cancellationToken)
    {
        var agora = relogio.GetUtcNow();
        var quando = request.PublicarEm is { } escolhida && escolhida > agora ? escolhida.ToUniversalTime() : agora;
        var aviso = AvisoGeral.Criar(request.Titulo!.Trim(), request.Texto!.Trim(), quando, agora);
        avisos.Adicionar(aviso);
        var agendado = quando > agora;
        Registrar(adminId, agendado ? TiposDeAcaoDoAdministrador.AvisoAgendado : TiposDeAcaoDoAdministrador.AvisoPublicado, aviso, agora);
        await avisos.SalvarAlteracoesAsync(cancellationToken);
        if (!agendado)
        {
            await PublicarAsync(aviso.Id, cancellationToken);
        }
    }

    /// <summary>
    /// Quem já fechou o pop-up não o vê de novo. Num aviso agendado, a hora também muda; sem hora, ele sai agora.
    /// </summary>
    public async Task<Resultado<Vazio>> EditarAsync(Guid adminId, Guid id, AvisoGeralRequest request, CancellationToken cancellationToken)
    {
        if (await avisos.BuscarAsync(id, cancellationToken) is not { RetiradoEm: null } aviso)
        {
            return ErrosDosAvisosGerais.NaoEncontrado;
        }

        var agora = relogio.GetUtcNow();
        aviso.Editar(request.Titulo!.Trim(), request.Texto!.Trim(), request.PublicarEm?.ToUniversalTime() ?? agora);
        Registrar(adminId, TiposDeAcaoDoAdministrador.AvisoEditado, aviso, agora);
        await avisos.SalvarAlteracoesAsync(cancellationToken);
        if (aviso.PublicadoEm is not null)
        {
            await avisos.RenomearNotificacoesAsync(id, aviso.Titulo, cancellationToken);
            await AvisarQueMudouAsync(cancellationToken);
        }
        else if (aviso.PublicarEm <= agora)
        {
            await PublicarAsync(id, cancellationToken);
        }

        return Vazio.Valor;
    }

    /// <summary>
    /// Some do pop-up e do sininho de todos. Um aviso que ainda não saiu é apagado.
    /// </summary>
    public async Task<Resultado<Vazio>> RetirarAsync(Guid adminId, Guid id, CancellationToken cancellationToken)
    {
        if (await avisos.BuscarAsync(id, cancellationToken) is not { RetiradoEm: null } aviso)
        {
            return ErrosDosAvisosGerais.NaoEncontrado;
        }

        var agora = relogio.GetUtcNow();
        Registrar(adminId, TiposDeAcaoDoAdministrador.AvisoRetirado, aviso, agora);
        if (aviso.PublicadoEm is null)
        {
            avisos.Remover(aviso);
            await avisos.SalvarAlteracoesAsync(cancellationToken);
            return Vazio.Valor;
        }

        aviso.Retirar(agora);
        await avisos.SalvarAlteracoesAsync(cancellationToken);
        await avisos.ApagarNotificacoesAsync(id, cancellationToken);
        await AvisarQueMudouAsync(cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// Os pop-ups que a pessoa ainda não fechou.
    /// </summary>
    public async Task<List<AvisoGeralResponse>> PendentesAsync(Guid userId, CancellationToken cancellationToken) =>
        [
            .. (await avisos.PendentesAsync(userId, relogio.GetUtcNow() - AvisoGeral.ValidadeDoPopUp, cancellationToken))
                .Select(Resposta),
        ];

    /// <summary>
    /// A página do aviso, aberta pelo sininho.
    /// </summary>
    public async Task<Resultado<AvisoGeralResponse>> VerAsync(Guid id, CancellationToken cancellationToken) =>
        await avisos.BuscarAsync(id, cancellationToken) is { PublicadoEm: not null, RetiradoEm: null } aviso
            ? Resposta(aviso)
            : ErrosDosAvisosGerais.NaoEncontrado;

    public async Task<Resultado<Vazio>> MarcarLidoAsync(Guid userId, Guid id, CancellationToken cancellationToken)
    {
        // Retirado enquanto estava na tela: não há o que gravar, e fechar não pode dar erro.
        if (await avisos.BuscarAsync(id, cancellationToken) is { PublicadoEm: not null, RetiradoEm: null })
        {
            await avisos.MarcarLidoAsync(new LeituraDoAviso(id, userId, relogio.GetUtcNow()), cancellationToken);
            try
            {
                await sininho.NaoLidasAsync(
                    userId, new ContagemDeNaoLidasResponse(await notificacoes.ContarNaoLidasAsync(userId, cancellationToken)), cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Falha ao empurrar a contagem do sininho");
            }
        }

        return Vazio.Valor;
    }

    /// <summary>
    /// Job de cada minuto: publica os agendados cuja hora chegou.
    /// </summary>
    public async Task PublicarVencidosAsync(CancellationToken cancellationToken)
    {
        foreach (var id in await avisos.VencidosAsync(relogio.GetUtcNow(), cancellationToken))
        {
            await PublicarAsync(id, cancellationToken);
        }
    }

    private async Task PublicarAsync(Guid id, CancellationToken cancellationToken)
    {
        var agora = relogio.GetUtcNow();
        var publicou = false;
        await transacao.ExecutarAsync(
            async () =>
            {
                publicou = await avisos.MarcarPublicadoAsync(id, agora, cancellationToken);
                if (publicou && await avisos.BuscarAsync(id, cancellationToken) is { } aviso)
                {
                    await avisos.NotificarTodosAsync(new AvisoGeralPublicado(id, aviso.Titulo), agora, cancellationToken);
                }
            },
            cancellationToken);
        if (publicou)
        {
            await AvisarQueMudouAsync(cancellationToken);
        }
    }

    // Quem está com o site aberto busca de novo; quem não receber vê ao entrar.
    private async Task AvisarQueMudouAsync(CancellationToken cancellationToken)
    {
        try
        {
            await tempoReal.MudaramAsync(cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Falha ao empurrar a mudança dos avisos gerais");
        }
    }

    private void Registrar(Guid adminId, string tipo, AvisoGeral aviso, DateTimeOffset agora) =>
        moderacao.Adicionar(AcaoDoAdministrador.Criar(adminId, tipo, aviso.Titulo, null, null, null, agora));

    private static AvisoGeralResponse Resposta(AvisoGeral a) => new(a.Id, a.Titulo, a.Texto, a.PublicadoEm!.Value);
}

/// <summary>
/// Job de cada minuto (Hangfire).
/// </summary>
public sealed class PublicacaoDeAvisos(AvisosGeraisService avisos)
{
    public const string IdDoJob = "publicacao-de-avisos";

    public Task ExecutarAsync(CancellationToken cancellationToken) => avisos.PublicarVencidosAsync(cancellationToken);
}
