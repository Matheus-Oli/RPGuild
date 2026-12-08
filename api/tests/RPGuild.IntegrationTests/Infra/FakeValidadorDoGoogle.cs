using System.Collections.Concurrent;
using RPGuild.Application.Contas;

namespace RPGuild.IntegrationTests.Infra;

/// <summary>
/// Faz o papel do Google nos testes: cada <see cref="Emitir"/> devolve um "ID token" que vale para aquela identidade.
/// Qualquer outro texto é token inválido.
/// </summary>
public sealed class FakeValidadorDoGoogle : IValidadorDoGoogle
{
    private readonly ConcurrentDictionary<string, IdentidadeDoGoogle> _tokens = new();

    /// <summary>
    /// false simula a API sem Google:ClientId.
    /// </summary>
    public bool Habilitado { get; set; } = true;

    public string Emitir(IdentidadeDoGoogle identidade)
    {
        var token = $"google-{Guid.NewGuid():N}";
        _tokens[token] = identidade;
        return token;
    }

    public Task<IdentidadeDoGoogle?> ValidarAsync(string idToken, CancellationToken cancellationToken) =>
        Task.FromResult(_tokens.GetValueOrDefault(idToken));
}
