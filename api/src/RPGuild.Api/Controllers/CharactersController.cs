using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Fichas;

namespace RPGuild.Api.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public sealed class CharactersController(FichaService fichas, LayoutDaFichaService layouts) : ControllerBase
{
    private const string MergePatch = "application/merge-patch+json";

    [HttpGet("campaigns/{campaignId:guid}/characters")]
    [ProducesResponseType<IReadOnlyList<FichaNaListaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Listar(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await fichas.ListarAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    [HttpPost("campaigns/{campaignId:guid}/characters")]
    [ProducesResponseType<FichaResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Criar(Guid campaignId, CriarFichaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fichas.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, ficha => Created($"/api/characters/{ficha.Id}", ficha));
    }

    // Personagens prontos: o mestre disponibiliza, o jogador escolhe e devolve.
    [HttpGet("campaigns/{campaignId:guid}/ready-characters")]
    [ProducesResponseType<IReadOnlyList<PersonagemProntoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Prontas(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await fichas.ProntasAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    [HttpPut("campaigns/{campaignId:guid}/ready-characters")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> LigarProntas(Guid campaignId, LigarProntasRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fichas.LigarVariasAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPut("characters/{id:guid}/ready")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Disponibilizar(Guid id, DisponibilizarFichaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fichas.DisponibilizarAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPost("characters/{id:guid}/take")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Escolher(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await fichas.EscolherAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpPost("characters/{id:guid}/return")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Devolver(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await fichas.DevolverAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    // Fabula Ultima, passo 14: os aliados (outros jogadores) e o benefício de uma Atividade de Acampamento.
    [HttpGet("campaigns/{campaignId:guid}/camp-allies")]
    [ProducesResponseType<IReadOnlyList<AliadoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Aliados(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await fichas.AliadosAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    // Fabula Ultima, passo 18: os NPCs que dá para Estudar e o Villain que entra em cena (+1 Ponto de Fabula por PJ).
    [HttpGet("campaigns/{campaignId:guid}/study-targets")]
    [ProducesResponseType<IReadOnlyList<AlvoDeEstudoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AlvosDeEstudo(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await fichas.AlvosDeEstudoAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    [HttpPost("campaigns/{campaignId:guid}/villain-enters")]
    [ProducesResponseType<VilaoEntrouResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> VilaoEntra(Guid campaignId, VilaoEntraRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fichas.VilaoEntraEmCenaAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, r => Ok(r));
    }

    [HttpPost("characters/{id:guid}/camp-benefits")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> BeneficioDeAcampamento(
        Guid id, BeneficioDeAcampamentoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fichas.ReceberBeneficioDeAcampamentoAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    // Fabula Ultima, Atlas Natural Fantasy p. 150: a iguaria do Gourmet na ficha de um aliado.
    [HttpPost("characters/{id:guid}/delicacies")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Iguaria(Guid id, IguariaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fichas.ReceberIguariaAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    // Fabula Ultima, efeitos automáticos: um efeito de outra criatura entra na caixa de entrada da ficha.
    [HttpPost("characters/{id:guid}/effects")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Efeito(Guid id, EfeitoRecebidoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fichas.ReceberEfeitoAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    // Fabula Ultima, Atlas High Fantasy p. 131: Poderes Zero Combinados (os parceiros e o efeito de dupla).
    [HttpGet("campaigns/{campaignId:guid}/zero-partners")]
    [ProducesResponseType<IReadOnlyList<ParceiroZeroResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ParceirosZero(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await fichas.ParceirosZeroAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    [HttpPost("characters/{id:guid}/zero-combined")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> PoderZeroCombinado(
        Guid id, PoderZeroCombinadoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fichas.UsarPoderZeroCombinadoAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpGet("characters/{id:guid}")]
    [ProducesResponseType<FichaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Detalhe(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await fichas.DetalheAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, ficha => Ok(ficha));
    }

    // Só application/merge-patch+json (RFC 7396); outro Content-Type dá 415.
    [HttpPatch("characters/{id:guid}")]
    [Consumes(MergePatch)]
    [ProducesResponseType<FichaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status415UnsupportedMediaType)]
    public async Task<IActionResult> Alterar(Guid id, [FromBody] JsonElement patch, CancellationToken cancellationToken)
    {
        var resultado = await fichas.AlterarAsync(User.Id(), id, patch, cancellationToken);
        return this.ParaResposta(resultado, ficha => Ok(ficha));
    }

    [HttpDelete("characters/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Excluir(Guid id, ExcluirFichaRequest request, CancellationToken cancellationToken)
    {
        var resultado = await fichas.ExcluirAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpGet("characters/{id:guid}/layout")]
    [ProducesResponseType<LayoutDaFichaResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Layout(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await layouts.ObterAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, layout => Ok(layout));
    }

    [HttpPut("characters/{id:guid}/layout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SalvarLayout(Guid id, SalvarLayoutRequest request, CancellationToken cancellationToken)
    {
        var resultado = await layouts.SalvarAsync(User.Id(), id, request, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    [HttpDelete("characters/{id:guid}/layout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RestaurarLayout(Guid id, CancellationToken cancellationToken)
    {
        var resultado = await layouts.RemoverAsync(User.Id(), id, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }
}
