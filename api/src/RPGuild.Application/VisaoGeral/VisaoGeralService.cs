using System.Text.Json.Serialization;
using RPGuild.Application.Sessoes;

namespace RPGuild.Application.VisaoGeral;

/// <param name="NaSemana">Os criados nos últimos 7 dias.</param>
public sealed record TotalResponse(
    [property: JsonPropertyName("total")] int Total,
    [property: JsonPropertyName("newThisWeek")] int NaSemana);

/// <param name="Dia">No fuso da agenda (Brasília).</param>
public sealed record DiaDeCrescimentoResponse(
    [property: JsonPropertyName("date")] DateOnly Dia,
    [property: JsonPropertyName("accounts")] int Contas,
    [property: JsonPropertyName("campaigns")] int Campanhas);

public sealed record PorSistemaResponse(
    [property: JsonPropertyName("system")] string Sistema,
    [property: JsonPropertyName("name")] string Nome,
    [property: JsonPropertyName("campaigns")] int Campanhas,
    [property: JsonPropertyName("workshopItems")] int Criacoes);

/// <param name="Usado">Em bytes. Null: não deu para medir.</param>
/// <param name="Limite">Em bytes.</param>
public sealed record UsoResponse(
    [property: JsonPropertyName("used")] long? Usado,
    [property: JsonPropertyName("limit")] long? Limite);

public sealed record UsoDoServidorResponse(
    [property: JsonPropertyName("database")] UsoResponse Banco,
    [property: JsonPropertyName("images")] UsoResponse Imagens,
    [property: JsonPropertyName("music")] UsoResponse Musicas,
    [property: JsonPropertyName("disk")] UsoResponse Disco,
    [property: JsonPropertyName("memory")] UsoResponse Memoria);

/// <param name="Etapa">Onde parou, se falhou.</param>
public sealed record BackupResponse(
    [property: JsonPropertyName("at")] DateTimeOffset Em,
    [property: JsonPropertyName("ok")] bool DeuCerto,
    [property: JsonPropertyName("step")] string? Etapa);

/// <param name="Vezes">Quantas vezes o mesmo erro aconteceu desde que o servidor subiu.</param>
public sealed record ErroDoSiteResponse(
    [property: JsonPropertyName("at")] DateTimeOffset Em,
    [property: JsonPropertyName("message")] string Mensagem,
    [property: JsonPropertyName("source")] string Origem,
    [property: JsonPropertyName("count")] int Vezes);

/// <param name="Crescimento">Um item por dia, do primeiro cadastro até hoje, inclusive os dias sem nada.</param>
/// <param name="Backup">Null: o servidor ainda não tem notícia de nenhum.</param>
public sealed record VisaoGeralResponse(
    [property: JsonPropertyName("accounts")] TotalResponse Contas,
    [property: JsonPropertyName("campaigns")] TotalResponse Campanhas,
    [property: JsonPropertyName("characters")] TotalResponse Fichas,
    [property: JsonPropertyName("active7")] int Ativos7,
    [property: JsonPropertyName("active30")] int Ativos30,
    [property: JsonPropertyName("growth")] IReadOnlyList<DiaDeCrescimentoResponse> Crescimento,
    [property: JsonPropertyName("systems")] IReadOnlyList<PorSistemaResponse> Sistemas,
    [property: JsonPropertyName("usage")] UsoDoServidorResponse Uso,
    [property: JsonPropertyName("backup")] BackupResponse? Backup,
    [property: JsonPropertyName("errors")] IReadOnlyList<ErroDoSiteResponse> Erros,
    [property: JsonPropertyName("serverSince")] DateTimeOffset ServidorDesde);

public interface IVisaoGeralRepository
{
    Task<(TotalResponse Contas, TotalResponse Campanhas, TotalResponse Fichas)> TotaisAsync(
        DateTimeOffset desde, CancellationToken cancellationToken);

    /// <summary>
    /// Quantas pessoas entraram ou voltaram ao site desde o instante.
    /// </summary>
    Task<int> AtivosAsync(DateTimeOffset desde, CancellationToken cancellationToken);

    Task<(IReadOnlyList<DateTimeOffset> Contas, IReadOnlyList<DateTimeOffset> Campanhas)> DatasDeCriacaoAsync(CancellationToken cancellationToken);

    Task<IReadOnlyList<PorSistemaResponse>> PorSistemaAsync(CancellationToken cancellationToken);
}

/// <summary>
/// O que só o servidor sabe: tamanhos, memória, backup e erros. O que não der para medir vem null, sem erro.
/// </summary>
public interface IMedidorDoServidor
{
    Task<UsoDoServidorResponse> UsoAsync(CancellationToken cancellationToken);

    BackupResponse? Backup();

    IReadOnlyList<ErroDoSiteResponse> Erros();

    DateTimeOffset NoArDesde { get; }
}

/// <summary>
/// A aba Visão geral da Administração. Só números: nada do conteúdo de campanhas, fichas ou conversas.
/// </summary>
public sealed class VisaoGeralService(
    IVisaoGeralRepository repositorio, IMedidorDoServidor servidor, AgendaOptions agenda, TimeProvider relogio)
{
    public async Task<VisaoGeralResponse> VerAsync(CancellationToken cancellationToken)
    {
        var agora = relogio.GetUtcNow();
        var (contas, campanhas, fichas) = await repositorio.TotaisAsync(agora.AddDays(-7), cancellationToken);
        var datas = await repositorio.DatasDeCriacaoAsync(cancellationToken);
        return new VisaoGeralResponse(
            contas,
            campanhas,
            fichas,
            await repositorio.AtivosAsync(agora.AddDays(-7), cancellationToken),
            await repositorio.AtivosAsync(agora.AddDays(-30), cancellationToken),
            Crescimento(datas.Contas, datas.Campanhas, agora, agenda.Fuso()),
            await repositorio.PorSistemaAsync(cancellationToken),
            await servidor.UsoAsync(cancellationToken),
            servidor.Backup(),
            servidor.Erros(),
            servidor.NoArDesde);
    }

    public static IReadOnlyList<DiaDeCrescimentoResponse> Crescimento(
        IReadOnlyList<DateTimeOffset> contas, IReadOnlyList<DateTimeOffset> campanhas, DateTimeOffset agora, TimeZoneInfo fuso)
    {
        DateOnly Dia(DateTimeOffset quando) => DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(quando, fuso).DateTime);
        var contasPorDia = contas.CountBy(Dia).ToDictionary();
        var campanhasPorDia = campanhas.CountBy(Dia).ToDictionary();
        var hoje = Dia(agora);
        var primeiro = contasPorDia.Keys.Concat(campanhasPorDia.Keys).Append(hoje).Min();
        return
        [
            .. Enumerable.Range(0, hoje.DayNumber - primeiro.DayNumber + 1)
                .Select(primeiro.AddDays)
                .Select(d => new DiaDeCrescimentoResponse(d, contasPorDia.GetValueOrDefault(d), campanhasPorDia.GetValueOrDefault(d))),
        ];
    }
}
