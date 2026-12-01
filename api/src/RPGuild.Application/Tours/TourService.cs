using RPGuild.Application.Comum;
using RPGuild.Domain.Tours;

namespace RPGuild.Application.Tours;

public sealed class TourService(ITourRepository tours, TimeProvider relogio)
{
    public Task<IReadOnlyList<TourVistoResponse>> ListarAsync(Guid userId, CancellationToken cancellationToken) =>
        tours.ListarAsync(userId, cancellationToken);

    public async Task<Resultado<Vazio>> MarcarVistoAsync(
        Guid userId, string tour, MarcarTourVistoRequest request, CancellationToken cancellationToken)
    {
        if (!Tour.EhValido(tour))
        {
            return ErrosDeTours.TourDesconhecido;
        }

        if (!Tour.VersaoEhValida(request.Versao))
        {
            return ErrosDeTours.VersaoInvalida;
        }

        await tours.MarcarVistoAsync(userId, tour, request.Versao, relogio.GetUtcNow(), cancellationToken);
        return Vazio.Valor;
    }
}
