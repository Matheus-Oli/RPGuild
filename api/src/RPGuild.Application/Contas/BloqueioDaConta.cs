using System.Collections.Concurrent;
using System.Globalization;
using System.Text.Json.Serialization;
using RPGuild.Application.Comum;
using RPGuild.Application.Sessoes;

namespace RPGuild.Application.Contas;

/// <param name="Ate">Null: banida, sem prazo.</param>
/// <param name="Motivo">O que a administração escreveu para a pessoa.</param>
public sealed record BloqueioDaConta(DateTimeOffset Desde, DateTimeOffset? Ate, string Motivo)
{
    public bool Vale(DateTimeOffset agora) => Ate is null || Ate > agora;
}

/// <summary>
/// O que a pessoa recebe quando é tirada do site.
/// </summary>
public sealed record ContaBloqueadaEvento([property: JsonPropertyName("message")] string Mensagem);

/// <summary>
/// Porta para tirar a pessoa do site na hora (SignalR, na Api): avisa as abas abertas e fecha as conexões dela.
/// </summary>
public interface IContaTempoReal
{
    Task DerrubarAsync(Guid userId, ContaBloqueadaEvento evento, CancellationToken cancellationToken);
}

/// <summary>
/// Quem está bloqueado agora, em memória, para conferir em toda requisição sem ir ao banco. Vale o que está no banco: a
/// lista é lida dele ao subir e de tempos em tempos.
/// </summary>
public sealed class ContasBloqueadas(TimeProvider relogio)
{
    private readonly Lock _trava = new();
    private ConcurrentDictionary<Guid, DateTimeOffset?> _contas = new();

    /// <summary>
    /// Sobe a cada bloqueio feito ou desfeito.
    /// </summary>
    public int Mudancas { get; private set; }

    public bool Esta(Guid userId) => _contas.TryGetValue(userId, out var ate) && (ate is null || ate > relogio.GetUtcNow());

    public void Bloquear(Guid userId, DateTimeOffset? ate)
    {
        lock (_trava)
        {
            _contas[userId] = ate;
            Mudancas++;
        }
    }

    public void Liberar(Guid userId)
    {
        lock (_trava)
        {
            _contas.TryRemove(userId, out _);
            Mudancas++;
        }
    }

    /// <param name="mudancas">O <see cref="Mudancas"/> de antes de ler o banco: se mudou no meio, a leitura já está velha.</param>
    public void Trocar(IReadOnlyDictionary<Guid, DateTimeOffset?> contas, int mudancas)
    {
        lock (_trava)
        {
            if (mudancas == Mudancas)
            {
                _contas = new(contas);
            }
        }
    }
}

/// <summary>
/// Confere na entrada (senha, Google e renovação da sessão) se a conta está suspensa ou banida.
/// </summary>
public sealed class BloqueioNaEntrada(AgendaOptions agenda, TimeProvider relogio)
{
    /// <summary>
    /// Extensão do 403: o front mostra a mensagem em vez de "sua sessão expirou".
    /// </summary>
    public const string Codigo = "account_blocked";

    public Erro? Conferir(DadosDoPerfil perfil) =>
        perfil.Bloqueio is { } bloqueio && bloqueio.Vale(relogio.GetUtcNow())
            ? new Erro(
                TipoErro.Proibido,
                bloqueio.Ate is null ? "Conta banida" : "Conta suspensa",
                Mensagem(bloqueio),
                new Dictionary<string, object> { ["code"] = Codigo })
            : null;

    public string Mensagem(BloqueioDaConta bloqueio) =>
        bloqueio.Ate is { } ate
            ? $"Sua conta está suspensa até {Momento(ate, agenda.Fuso())}. Motivo: {bloqueio.Motivo}"
            : $"Sua conta foi banida do RPGuild. Motivo: {bloqueio.Motivo}";

    public static string Momento(DateTimeOffset quando, TimeZoneInfo fuso)
    {
        var local = TimeZoneInfo.ConvertTime(quando, fuso);
        return local.ToString("dd'/'MM'/'yyyy' às 'HH'h'mm", CultureInfo.InvariantCulture);
    }

    public static string Dia(DateTimeOffset quando, TimeZoneInfo fuso) =>
        TimeZoneInfo.ConvertTime(quando, fuso).ToString("dd'/'MM'/'yyyy", CultureInfo.InvariantCulture);
}
