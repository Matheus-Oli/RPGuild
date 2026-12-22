using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RPGuild.Api.Http;
using RPGuild.Application.Veiculos;

namespace RPGuild.Api.Controllers;

/// <summary>
/// O Veículo de Grupo da campanha de Fabula Ultima (Atlas Techno Fantasy, passo 17). Campanha de outro sistema: 409
/// materials_only_fu (o mesmo código dos materiais).
/// </summary>
[ApiController]
[Authorize]
[Route("api/campaigns/{campaignId:guid}/vehicles")]
public sealed class VeiculosController(VeiculoService veiculos) : ControllerBase
{
    /// <summary>
    /// Os veículos da campanha (qualquer membro).
    /// </summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<VeiculoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Listar(Guid campaignId, CancellationToken cancellationToken)
    {
        var resultado = await veiculos.ListarAsync(User.Id(), campaignId, cancellationToken);
        return this.ParaResposta(resultado, lista => Ok(lista));
    }

    /// <summary>
    /// Qualquer membro cria; o veículo nasce com o nível do personagem mais alto do grupo.
    /// </summary>
    [HttpPost]
    [ProducesResponseType<VeiculoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar(Guid campaignId, SalvarVeiculoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await veiculos.CriarAsync(User.Id(), campaignId, request, cancellationToken);
        return this.ParaResposta(resultado, v => StatusCode(StatusCodes.Status201Created, v));
    }

    /// <summary>
    /// Qualquer membro edita a ficha (o nível não muda aqui).
    /// </summary>
    [HttpPut("{veiculoId:guid}")]
    [ProducesResponseType<VeiculoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Editar(
        Guid campaignId, Guid veiculoId, SalvarVeiculoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await veiculos.EditarAsync(User.Id(), campaignId, veiculoId, request, cancellationToken);
        return this.ParaResposta(resultado, v => Ok(v));
    }

    /// <summary>
    /// "Atualizar no porto": o nível passa a ser o do personagem mais alto do grupo (só o mestre).
    /// </summary>
    [HttpPost("{veiculoId:guid}/dock")]
    [ProducesResponseType<VeiculoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AtualizarNoPorto(Guid campaignId, Guid veiculoId, CancellationToken cancellationToken)
    {
        var resultado = await veiculos.AtualizarNoPortoAsync(User.Id(), campaignId, veiculoId, cancellationToken);
        return this.ParaResposta(resultado, v => Ok(v));
    }

    [HttpDelete("{veiculoId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Apagar(Guid campaignId, Guid veiculoId, CancellationToken cancellationToken)
    {
        var resultado = await veiculos.ApagarAsync(User.Id(), campaignId, veiculoId, cancellationToken);
        return this.ParaResposta(resultado, _ => NoContent());
    }

    /// <summary>
    /// Liga ou desliga o modo veículo (só o mestre). Ligar começa a batalha do zero.
    /// </summary>
    [HttpPut("{veiculoId:guid}/battle/mode")]
    [ProducesResponseType<VeiculoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> MudarModo(
        Guid campaignId, Guid veiculoId, ModoDoVeiculoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await veiculos.MudarModoAsync(User.Id(), campaignId, veiculoId, request, cancellationToken);
        return this.ParaResposta(resultado, v => Ok(v));
    }

    /// <summary>
    /// O papel de uma ficha na batalha (tripulante, individual ou sair): o dono dela ou o mestre.
    /// </summary>
    [HttpPut("{veiculoId:guid}/battle/crew")]
    [ProducesResponseType<VeiculoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeclararPapel(
        Guid campaignId, Guid veiculoId, TripulacaoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await veiculos.DeclararPapelAsync(User.Id(), campaignId, veiculoId, request, cancellationToken);
        return this.ParaResposta(resultado, v => Ok(v));
    }

    /// <summary>
    /// PV, PM, condições e rendição do veículo na batalha (qualquer membro, com o modo ligado).
    /// </summary>
    [HttpPut("{veiculoId:guid}/battle/state")]
    [ProducesResponseType<VeiculoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> MudarEstado(
        Guid campaignId, Guid veiculoId, EstadoDoVeiculoRequest request, CancellationToken cancellationToken)
    {
        var resultado = await veiculos.MudarEstadoAsync(User.Id(), campaignId, veiculoId, request, cancellationToken);
        return this.ParaResposta(resultado, v => Ok(v));
    }
}
