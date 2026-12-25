using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using RPGuild.Application.VisaoGeral;

namespace RPGuild.Infrastructure.VisaoGeral;

/// <summary>
/// Guarda em memória os últimos erros do log, para a Visão geral. Some quando o servidor reinicia; o log completo continua
/// no Docker.
/// </summary>
public sealed class ErrosRecentes(TimeProvider relogio) : ILoggerProvider
{
    private const int Maximo = 20;
    private const int MensagemTamanhoMaximo = 300;

    private readonly Lock _trava = new();
    private readonly List<ErroDoSiteResponse> _erros = [];

    // O EF registra o SQL de cada comando que falha, sem dizer o erro. Quem chamou registra a exceção em seguida.
    private const string ComandosDoBanco = "Microsoft.EntityFrameworkCore.Database.Command";

    public ILogger CreateLogger(string categoryName) =>
        categoryName == ComandosDoBanco ? NullLogger.Instance : new Registro(this, categoryName);

    /// <summary>
    /// Do mais novo ao mais antigo.
    /// </summary>
    public IReadOnlyList<ErroDoSiteResponse> Listar()
    {
        lock (_trava)
        {
            return [.. _erros];
        }
    }

    public void Dispose()
    {
    }

    private void Guardar(string categoria, string modelo, Exception? erro)
    {
        // Só o modelo da mensagem e o tipo da exceção: os valores podem ter dados das pessoas.
        var mensagem = erro is null ? modelo : $"{modelo} ({erro.GetType().Name})";
        mensagem = mensagem.Length > MensagemTamanhoMaximo ? mensagem[..MensagemTamanhoMaximo] : mensagem;
        var origem = categoria[(categoria.LastIndexOf('.') + 1)..];
        lock (_trava)
        {
            var igual = _erros.FindIndex(e => e.Mensagem == mensagem && e.Origem == origem);
            var vezes = 1;
            if (igual >= 0)
            {
                vezes += _erros[igual].Vezes;
                _erros.RemoveAt(igual);
            }

            _erros.Insert(0, new ErroDoSiteResponse(relogio.GetUtcNow(), mensagem, origem, vezes));
            if (_erros.Count > Maximo)
            {
                _erros.RemoveAt(Maximo);
            }
        }
    }

    private sealed class Registro(ErrosRecentes erros, string categoria) : ILogger
    {
        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => logLevel is LogLevel.Error or LogLevel.Critical;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            if (!IsEnabled(logLevel))
            {
                return;
            }

            var modelo = (state as IEnumerable<KeyValuePair<string, object?>>)?
                .FirstOrDefault(p => p.Key == "{OriginalFormat}").Value as string;
            erros.Guardar(categoria, modelo ?? "Erro sem descrição", exception);
        }
    }
}
