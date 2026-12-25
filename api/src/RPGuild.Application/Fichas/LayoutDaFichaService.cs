using System.Text.Json;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Comum;

namespace RPGuild.Application.Fichas;

/// <summary>
/// O layout do "Organizar ficha", de cada usuário em cada ficha. Quem pode ver a ficha (<see cref="FichaService"/>) tem o seu;
/// o de um usuário nunca aparece para outro. Para quem não vê a ficha, ela "não existe" (404).
/// </summary>
public sealed class LayoutDaFichaService(
    IFichaRepository fichas, ILayoutDaFichaRepository layouts, AcessoACampanha acessos, TimeProvider relogio)
{
    /// <summary>
    /// Limite do layout, em bytes UTF-8 do JSON compacto (64 KB).
    /// </summary>
    public const int LayoutTamanhoMaximo = 64 * 1024;

    public async Task<Resultado<LayoutDaFichaResponse>> ObterAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken)
    {
        if (!await PodeVerAsync(userId, fichaId, cancellationToken))
        {
            return ErrosDeFicha.FichaNaoEncontrada;
        }

        var layout = await layouts.BuscarAsync(userId, fichaId, cancellationToken);
        return new LayoutDaFichaResponse(layout is null ? null : Json(layout));
    }

    public async Task<Resultado<Vazio>> SalvarAsync(
        Guid userId, Guid fichaId, SalvarLayoutRequest request, CancellationToken cancellationToken)
    {
        if (request.Layout is not { ValueKind: JsonValueKind.Object } layout)
        {
            return ErrosDeFicha.LayoutInvalido;
        }

        var texto = JsonSerializer.Serialize(layout, RegrasDeFicha.Json);
        if (System.Text.Encoding.UTF8.GetByteCount(texto) > LayoutTamanhoMaximo)
        {
            return ErrosDeFicha.LayoutGrandeDemais;
        }

        if (!await PodeVerAsync(userId, fichaId, cancellationToken))
        {
            return ErrosDeFicha.FichaNaoEncontrada;
        }

        await layouts.SalvarAsync(userId, fichaId, texto, relogio.GetUtcNow(), cancellationToken);
        return Vazio.Valor;
    }

    /// <summary>
    /// "Restaurar layout padrão". Sem erro se o usuário nunca salvou.
    /// </summary>
    public async Task<Resultado<Vazio>> RemoverAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken)
    {
        if (!await PodeVerAsync(userId, fichaId, cancellationToken))
        {
            return ErrosDeFicha.FichaNaoEncontrada;
        }

        await layouts.RemoverAsync(userId, fichaId, cancellationToken);
        return Vazio.Valor;
    }

    private async Task<bool> PodeVerAsync(Guid userId, Guid fichaId, CancellationToken cancellationToken) =>
        await fichas.BuscarAsync(fichaId, cancellationToken) is { } guardada
        && await FichaService.PodeVerAsync(guardada, userId, acessos, cancellationToken);

    private static JsonElement Json(string texto)
    {
        using var documento = JsonDocument.Parse(texto);
        return documento.RootElement.Clone();
    }
}
