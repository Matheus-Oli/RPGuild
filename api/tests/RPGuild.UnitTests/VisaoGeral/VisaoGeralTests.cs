using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Time.Testing;
using RPGuild.Application.VisaoGeral;
using RPGuild.Infrastructure.VisaoGeral;

namespace RPGuild.UnitTests.VisaoGeral;

public class VisaoGeralTests
{
    private static readonly TimeZoneInfo Brasilia = TimeZoneInfo.CreateCustomTimeZone("brt", TimeSpan.FromHours(-3), "brt", "brt");

    [Fact]
    public void Crescimento_UsaODiaDeBrasilia_EPreencheOsDiasVazios()
    {
        // 01h de 25/12 em UTC ainda é dia 24 em Brasília.
        var dias = VisaoGeralService.Crescimento(
            [Utc(22, 12), Utc(25, 1), Utc(25, 2)], [Utc(25, 15)], agora: Utc(25, 16), Brasilia);

        dias.Select(d => (d.Dia.Day, d.Contas, d.Campanhas)).ShouldBe([(22, 1, 0), (23, 0, 0), (24, 2, 0), (25, 0, 1)]);
    }

    [Fact]
    public void Crescimento_SemNada_TemSoHoje() =>
        VisaoGeralService.Crescimento([], [], Utc(25, 16), Brasilia).Count.ShouldBe(1);

    [Fact]
    public void ErrosRecentes_JuntaOsIguais_ENaoGuardaOsValores()
    {
        using var erros = new ErrosRecentes(new FakeTimeProvider(Utc(25, 16)));
        var log = erros.CreateLogger("RPGuild.Application.Notificacoes.EnvioDeEmail");

        log.LogWarning("Só um aviso");
        log.LogError(new InvalidOperationException("segredo"), "Falha ao enviar para {Para}", "ana@example.com");
        log.LogError("Outro erro");
        log.LogError(new InvalidOperationException("segredo"), "Falha ao enviar para {Para}", "pedro@example.com");

        erros.Listar().Select(e => (e.Mensagem, e.Origem, e.Vezes)).ShouldBe(
        [
            ("Falha ao enviar para {Para} (InvalidOperationException)", "EnvioDeEmail", 2),
            ("Outro erro", "EnvioDeEmail", 1),
        ]);
    }

    private static DateTimeOffset Utc(int dia, int hora) => new(2026, 12, dia, hora, 0, 0, TimeSpan.Zero);
}
