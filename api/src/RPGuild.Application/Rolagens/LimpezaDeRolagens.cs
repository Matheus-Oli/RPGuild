namespace RPGuild.Application.Rolagens;

/// <summary>
/// Job diário (Hangfire): apaga as rolagens e os pedidos de teste (abertos ou encerrados) criados há mais de 7 dias, de
/// todas as campanhas, em lotes.
/// </summary>
public sealed class LimpezaDeRolagens(IRolagemRepository rolagens, TimeProvider relogio)
{
    public const string IdDoJob = "limpeza-de-rolagens";

    /// <summary>
    /// Roda às 04:00 no fuso de Agenda:FusoHorario, horário de pouco uso.
    /// </summary>
    public const int Hora = 4;

    public const int Lote = 1000;

    public async Task ExecutarAsync(CancellationToken cancellationToken)
    {
        var limite = relogio.GetUtcNow() - RegrasDeRolagem.Retencao;
        int apagados;
        do
        {
            apagados = await rolagens.ApagarPedidosCriadosAntesDeAsync(limite, Lote, cancellationToken);
        }
        while (apagados == Lote);

        do
        {
            apagados = await rolagens.ApagarCriadasAntesDeAsync(limite, Lote, cancellationToken);
        }
        while (apagados == Lote);
    }
}
