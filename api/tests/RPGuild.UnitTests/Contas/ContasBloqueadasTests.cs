using Microsoft.Extensions.Time.Testing;
using RPGuild.Application.Contas;

namespace RPGuild.UnitTests.Contas;

public class ContasBloqueadasTests
{
    private static readonly DateTimeOffset Agora = new(2026, 12, 25, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Suspensa_VoltaSozinha_EBanidaNao()
    {
        var relogio = new FakeTimeProvider(Agora);
        var contas = new ContasBloqueadas(relogio);
        var (suspensa, banida) = (Guid.NewGuid(), Guid.NewGuid());
        contas.Bloquear(suspensa, Agora.AddDays(1));
        contas.Bloquear(banida, null);
        contas.Esta(suspensa).ShouldBeTrue();

        relogio.Advance(TimeSpan.FromDays(1));

        contas.Esta(suspensa).ShouldBeFalse();
        contas.Esta(banida).ShouldBeTrue();
        contas.Liberar(banida);
        contas.Esta(banida).ShouldBeFalse();
    }

    [Fact]
    public void Trocar_ComLeituraVelha_NaoPerdeOBloqueioFeitoNoMeio()
    {
        var contas = new ContasBloqueadas(new FakeTimeProvider(Agora));
        var pessoa = Guid.NewGuid();
        var antes = contas.Mudancas;
        contas.Bloquear(pessoa, null);

        contas.Trocar(new Dictionary<Guid, DateTimeOffset?>(), antes);
        contas.Esta(pessoa).ShouldBeTrue();

        contas.Trocar(new Dictionary<Guid, DateTimeOffset?>(), contas.Mudancas);
        contas.Esta(pessoa).ShouldBeFalse();
    }
}
