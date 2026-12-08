using System.Net;
using RPGuild.IntegrationTests.Infra;

namespace RPGuild.IntegrationTests.Mapas;

public sealed record DonoDoAlfineteResponse(Guid UserId, string Nome, string Nick, string? CorDoDado);

public sealed record AlfineteResponse(
    Guid Id,
    Guid FichaId,
    string FichaNome,
    string? RetratoUrl,
    DonoDoAlfineteResponse Dono,
    bool Npc,
    double X,
    double Y,
    bool PodeMover);

public sealed record MapaResponse(bool Ligado, string? ImagemUrl, List<AlfineteResponse> Alfinetes);

public sealed record FichaCriadaResponse(Guid Id);

/// <summary>
/// Chamadas do mapa da campanha nos testes.
/// </summary>
public static class MapaDeTeste
{
    public static string Mapa(Guid campanhaId) => $"/api/campaigns/{campanhaId}/map";

    public static string Alfinete(Guid campanhaId, Guid fichaId) => $"{Mapa(campanhaId)}/pins/{fichaId}";

    /// <summary>
    /// Path de imagem de mapa nova na pasta do usuário, como o que o POST /api/uploads/sign (tipo "map") gera.
    /// </summary>
    public static string NovaImagemDeMapa(this UsuarioLogado logado) => $"maps/{logado.Id}/{Guid.NewGuid()}.webp";

    public static async Task<HttpResponseMessage> MudarMapaAsync(
        this RPGuildApiFactory factory, UsuarioLogado logado, Guid campanhaId, object corpo)
    {
        using var cliente = factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PutAsJsonAsync(Mapa(campanhaId), corpo);
    }

    /// <summary>
    /// Liga o mapa com uma imagem nova do mestre. Devolve o path da imagem.
    /// </summary>
    public static async Task<string> LigarMapaAsync(this RPGuildApiFactory factory, UsuarioLogado mestre, Guid campanhaId)
    {
        var imagem = mestre.NovaImagemDeMapa();
        var resposta = await factory.MudarMapaAsync(mestre, campanhaId, new { ligado = true, imagemPath = imagem });
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        return imagem;
    }

    public static async Task<MapaResponse> VerMapaAsync(this RPGuildApiFactory factory, UsuarioLogado logado, Guid campanhaId)
    {
        var resposta = await factory.GetAsync(logado, Mapa(campanhaId));
        resposta.StatusCode.ShouldBe(HttpStatusCode.OK);
        return (await resposta.Content.ReadFromJsonAsync<MapaResponse>())!;
    }

    public static async Task<HttpResponseMessage> ColocarAlfineteAsync(
        this RPGuildApiFactory factory, UsuarioLogado logado, Guid campanhaId, Guid fichaId, double x, double y)
    {
        using var cliente = factory.CriarClienteAutenticado(logado.AccessToken);
        return await cliente.PutAsJsonAsync(Alfinete(campanhaId, fichaId), new { x, y });
    }

    public static Task<HttpResponseMessage> RemoverAlfineteAsync(
        this RPGuildApiFactory factory, UsuarioLogado logado, Guid campanhaId, Guid fichaId) =>
        factory.DeleteAsync(logado, Alfinete(campanhaId, fichaId));

    /// <summary>
    /// Cria uma ficha do usuário na campanha (do mestre, é um NPC).
    /// </summary>
    public static async Task<Guid> CriarFichaAsync(
        this RPGuildApiFactory factory, UsuarioLogado dono, Guid campanhaId, string nome = "Aragorn")
    {
        using var cliente = factory.CriarClienteAutenticado(dono.AccessToken);
        var resposta = await cliente.PostAsJsonAsync($"/api/campaigns/{campanhaId}/characters", new { nome });
        resposta.StatusCode.ShouldBe(HttpStatusCode.Created);
        return (await resposta.Content.ReadFromJsonAsync<FichaCriadaResponse>())!.Id;
    }
}
