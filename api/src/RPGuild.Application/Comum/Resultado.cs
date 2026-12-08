namespace RPGuild.Application.Comum;

public enum TipoErro
{
    Validacao,
    NaoAutorizado,
    Conflito,
    Bloqueado,
    NaoEncontrado,
    Proibido,

    /// <summary>
    /// 429: espere antes de tentar de novo. A extensão "aguardeSegundos" vira o header Retry-After.
    /// </summary>
    MuitasRequisicoes,

    /// <summary>
    /// 503: o recurso depende de uma configuração que este ambiente não tem (ex.: o Client ID do Google).
    /// </summary>
    Indisponivel,
}

/// <summary>
/// Falha esperada de um caso de uso. A Api traduz o <see cref="Tipo"/> para o status HTTP.
/// </summary>
/// <param name="Extensoes">Campos a mais no ProblemDetails (ex.: quais convidados foram recusados).</param>
public sealed record Erro(TipoErro Tipo, string Titulo, string Detalhe, IReadOnlyDictionary<string, object>? Extensoes = null);

/// <summary>
/// Valor de sucesso de um caso de uso que não devolve nada.
/// </summary>
public sealed record Vazio
{
    public static readonly Vazio Valor = new();

    private Vazio()
    {
    }
}

public sealed class Resultado<T>
{
    private Resultado(T? valor, Erro? erro)
    {
        Valor = valor;
        Erro = erro;
    }

    public bool Sucesso => Erro is null;

    public T? Valor { get; }

    public Erro? Erro { get; }

    public static implicit operator Resultado<T>(T valor) => new(valor, null);

    public static implicit operator Resultado<T>(Erro erro) => new(default, erro);
}
